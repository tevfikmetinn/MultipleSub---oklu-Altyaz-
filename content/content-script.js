/*
 * Multi-Subtitle Overlay — content script
 *
 * Sorumluluklar:
 *  - Sayfadaki <video> elementlerini tespit etmek
 *  - Kullanıcı bir video için ekli hale gelmek istediğinde overlay enjekte etmek
 *  - Overlay'i videonun boyutuna ve konumuna yapıştırmak (ResizeObserver + IntersectionObserver)
 *  - Fullscreen değişimlerinde overlay'i doğru parent'a taşımak
 *  - Popup'tan gelen komutları dinlemek (add track, remove track, style patch, offset, enable/disable)
 *  - Ayarları storage'a per-origin per-video kaydetmek
 *  - Sürükle-bırak ve resize etkileşimi
 */
(function () {
  "use strict";

  if (window.__MSO_CONTENT_LOADED__) return;
  window.__MSO_CONTENT_LOADED__ = true;

  const MSO = window.MSO;
  const api = window.browser || window.chrome;

  // ---------- Video keşif ----------
  const videoRegistry = new Map(); // video element -> { id, overlayEl, engine }
  let nextVideoId = 1;

  function findAllVideos() {
    // Include shadow DOM'daki video'ları da bul
    const found = [];
    const walk = (root) => {
      const vids = root.querySelectorAll ? root.querySelectorAll("video") : [];
      for (const v of vids) found.push(v);
      const all = root.querySelectorAll ? root.querySelectorAll("*") : [];
      for (const el of all) {
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(document);
    return found.filter((v) => {
      const rect = v.getBoundingClientRect();
      return rect.width >= 80 && rect.height >= 60; // ignore tiny hidden videos
    });
  }

  function describeVideo(v) {
    const rect = v.getBoundingClientRect();
    const src = v.currentSrc || v.src || "";
    const title =
      v.getAttribute("title") ||
      (v.closest("[title]") && v.closest("[title]").getAttribute("title")) ||
      (document.title ? document.title : "video");
    const meta = videoRegistry.get(v);
    return {
      id: meta ? meta.id : null,
      title: title.slice(0, 100),
      src: src.slice(0, 200),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      duration: isFinite(v.duration) ? v.duration : null,
      attached: !!meta
    };
  }

  function ensureVideoRegistered(v) {
    let meta = videoRegistry.get(v);
    if (!meta) {
      meta = { id: "v" + nextVideoId++, overlayEl: null, engine: null };
      videoRegistry.set(v, meta);
    }
    return meta;
  }

  function findVideoById(id) {
    for (const [v, meta] of videoRegistry.entries()) {
      if (meta.id === id) return v;
    }
    return null;
  }

  // ---------- Overlay tutturma ----------
  function attachOverlayToVideo(video) {
    const meta = ensureVideoRegistered(video);
    if (meta.overlayEl) return meta;

    const overlay = document.createElement("div");
    overlay.className = "mso-overlay";
    overlay.dataset.msoOverlay = "1";
    document.body.appendChild(overlay);

    positionOverlay(overlay, video);

    const engine = new MSO.SubtitleEngine(video, overlay);
    engine.start();

    meta.overlayEl = overlay;
    meta.engine = engine;

    // Konumu her frame'de günceller — layout değişimlerinde gecikme yok
    const rafLoop = () => {
      if (!meta.overlayEl) return;
      positionOverlay(meta.overlayEl, video);
      meta._posRaf = requestAnimationFrame(rafLoop);
    };
    meta._posRaf = requestAnimationFrame(rafLoop);

    // Fullscreen sırasında overlay'i fullscreen root'un içine taşı
    const onFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl && fsEl.contains(video)) {
        // Fullscreen içine taşı ki üstünde görünsün
        if (overlay.parentNode !== fsEl) fsEl.appendChild(overlay);
        overlay.classList.add("mso-fullscreen");
      } else {
        if (overlay.parentNode !== document.body) document.body.appendChild(overlay);
        overlay.classList.remove("mso-fullscreen");
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    meta._detachFs = () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };

    return meta;
  }

  function positionOverlay(overlay, video) {
    // Overlay pozisyonu videoya göre — hem normal hem fullscreen için doğru çalışır
    if (overlay.classList.contains("mso-fullscreen")) {
      overlay.style.left = "0";
      overlay.style.top = "0";
      overlay.style.width = "100%";
      overlay.style.height = "100%";
      overlay.style.position = "absolute";
      return;
    }
    const rect = video.getBoundingClientRect();
    overlay.style.position = "fixed";
    overlay.style.left = rect.left + "px";
    overlay.style.top = rect.top + "px";
    overlay.style.width = rect.width + "px";
    overlay.style.height = rect.height + "px";
    // pointer-events kısmen açık: sürükle-bırak sadece etkin track içinde tetiklenmeli,
    // videonun tıklama olayları overlay'in boşluğuna çarpmamalı → CSS'te handle
  }

  function detachOverlayFromVideo(video) {
    const meta = videoRegistry.get(video);
    if (!meta) return;
    if (meta._posRaf) cancelAnimationFrame(meta._posRaf);
    if (meta._detachFs) meta._detachFs();
    if (meta.engine) meta.engine.stop();
    if (meta.overlayEl && meta.overlayEl.parentNode)
      meta.overlayEl.parentNode.removeChild(meta.overlayEl);
    meta.overlayEl = null;
    meta.engine = null;
  }

  // ---------- Sürükle-bırak + Resize ----------
  // Kullanıcı overlay üzerindeki bir track'i tutup sürükleyebilir; boyut kollarıyla yeniden boyutlandırabilir.
  let interactionMode = false; // popup'tan açılıp kapatılır
  function setInteractionMode(v) {
    interactionMode = !!v;
    for (const meta of videoRegistry.values()) {
      if (meta.overlayEl) {
        meta.overlayEl.classList.toggle("mso-interactive", interactionMode);
      }
    }
  }

  function onOverlayPointerDown(ev) {
    if (!interactionMode) return;
    const trackEl = ev.target.closest(".mso-track");
    if (!trackEl) return;
    const overlay = trackEl.parentElement;
    if (!overlay || !overlay.classList.contains("mso-overlay")) return;
    const videoMeta = [...videoRegistry.values()].find((m) => m.overlayEl === overlay);
    if (!videoMeta) return;
    const trackId = trackEl.dataset.trackId;
    const track = videoMeta.engine.getTrack(trackId);
    if (!track) return;

    ev.preventDefault();
    ev.stopPropagation();

    const isResize = ev.target.classList.contains("mso-resize");
    const overlayRect = overlay.getBoundingClientRect();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const startStyle = Object.assign({}, track.style);

    const onMove = (e) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (isResize) {
        const dir = ev.target.dataset.dir || "se";
        // basit yaklaşım: dx pozitifse font/kutu büyüsün
        const sign = dir.includes("e") || dir.includes("s") ? 1 : -1;
        const delta = (dx + dy) / 4;
        const newFs = Math.max(10, Math.min(120, startStyle.fontSize + sign * delta));
        track.setStyle({ fontSize: Math.round(newFs) });
      } else {
        const nxPct = ((startStyle.x * overlayRect.width) / 100 + dx) / overlayRect.width * 100;
        const nyPct = ((startStyle.y * overlayRect.height) / 100 + dy) / overlayRect.height * 100;
        track.setStyle({
          x: Math.max(0, Math.min(100, nxPct)),
          y: Math.max(0, Math.min(100, nyPct))
        });
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      // Değişiklikleri storage'a kaydet
      saveTrackStyle(videoMeta.id, trackId, track.style);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  document.addEventListener("pointerdown", onOverlayPointerDown, true);

  // ---------- Storage ----------
  // Yapı: { [origin]: { [videoId]: { tracks: [{id, label, style, offsetMs, enabled}] } }, settings: {...} }
  function storageKeyForOrigin() {
    return "site:" + location.origin;
  }

  async function loadSiteState() {
    const key = storageKeyForOrigin();
    const r = await api.storage.local.get(key);
    return (r && r[key]) || { videos: {} };
  }

  async function saveSiteState(state) {
    const key = storageKeyForOrigin();
    await api.storage.local.set({ [key]: state });
  }

  async function saveTrackStyle(videoId, trackId, style) {
    const state = await loadSiteState();
    state.videos = state.videos || {};
    state.videos[videoId] = state.videos[videoId] || { tracks: [] };
    const t = state.videos[videoId].tracks.find((x) => x.id === trackId);
    if (t) {
      t.style = style;
      await saveSiteState(state);
    }
  }

  async function persistTrack(videoId, trackObj) {
    const state = await loadSiteState();
    state.videos = state.videos || {};
    state.videos[videoId] = state.videos[videoId] || { tracks: [] };
    const idx = state.videos[videoId].tracks.findIndex((x) => x.id === trackObj.id);
    const entry = {
      id: trackObj.id,
      label: trackObj.label,
      style: trackObj.style,
      offsetMs: trackObj.offsetMs,
      enabled: trackObj.enabled,
      // cues çok büyük olabilir, storage'a koymayalım — kullanıcı yeniden yüklesin
      cuesCount: trackObj.cues.length
    };
    if (idx >= 0) state.videos[videoId].tracks[idx] = entry;
    else state.videos[videoId].tracks.push(entry);
    await saveSiteState(state);
  }

  // ---------- Mesajlaşma ----------
  api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    (async () => {
      try {
        const res = await handleMessage(msg);
        sendResponse({ ok: true, data: res });
      } catch (e) {
        sendResponse({ ok: false, error: (e && e.message) || String(e) });
      }
    })();
    return true; // async
  });

  async function handleMessage(msg) {
    switch (msg.type) {
      case "PING":
        return { pong: true, href: location.href };

      case "LIST_VIDEOS": {
        const vids = findAllVideos();
        for (const v of vids) ensureVideoRegistered(v);
        return vids.map(describeVideo);
      }

      case "HIGHLIGHT_VIDEO": {
        const v = findVideoById(msg.videoId);
        if (v) flashHighlight(v);
        return { ok: !!v };
      }

      case "ATTACH_VIDEO": {
        const v = findVideoById(msg.videoId);
        if (!v) throw new Error("Video not found");
        attachOverlayToVideo(v);
        return describeVideo(v);
      }

      case "DETACH_VIDEO": {
        const v = findVideoById(msg.videoId);
        if (!v) throw new Error("Video not found");
        detachOverlayFromVideo(v);
        return { ok: true };
      }

      case "ADD_TRACK": {
        const v = findVideoById(msg.videoId);
        if (!v) throw new Error("Video not found");
        const meta = attachOverlayToVideo(v);
        const parser = msg.format === "vtt" ? MSO.parseVTT : MSO.parseSRT;
        const cues = parser(msg.raw);
        if (!cues.length) throw new Error("No cues parsed");
        const trackId = "t" + Date.now() + Math.floor(Math.random() * 1000);
        const track = new MSO.SubtitleTrack({
          id: trackId,
          label: msg.label || "Track",
          cues,
          style: msg.style
        });
        if (msg.offsetMs) track.setOffset(msg.offsetMs);
        meta.engine.addTrack(track);
        await persistTrack(meta.id, track);
        return {
          id: trackId,
          label: track.label,
          cuesCount: cues.length,
          durationMs: track.durationMs,
          videoDurationMs: isFinite(v.duration) ? Math.round(v.duration * 1000) : null
        };
      }

      case "REMOVE_TRACK": {
        const v = findVideoById(msg.videoId);
        if (!v) throw new Error("Video not found");
        const meta = videoRegistry.get(v);
        if (meta && meta.engine) meta.engine.removeTrack(msg.trackId);
        const state = await loadSiteState();
        if (state.videos && state.videos[meta.id]) {
          state.videos[meta.id].tracks = state.videos[meta.id].tracks.filter(
            (t) => t.id !== msg.trackId
          );
          await saveSiteState(state);
        }
        return { ok: true };
      }

      case "SET_TRACK_STYLE": {
        const v = findVideoById(msg.videoId);
        const meta = v && videoRegistry.get(v);
        const t = meta && meta.engine && meta.engine.getTrack(msg.trackId);
        if (!t) throw new Error("Track not found");
        t.setStyle(msg.style);
        await saveTrackStyle(meta.id, msg.trackId, t.style);
        return { style: t.style };
      }

      case "SET_TRACK_OFFSET": {
        const v = findVideoById(msg.videoId);
        const meta = v && videoRegistry.get(v);
        const t = meta && meta.engine && meta.engine.getTrack(msg.trackId);
        if (!t) throw new Error("Track not found");
        t.setOffset(msg.offsetMs);
        await persistTrack(meta.id, t);
        return { offsetMs: t.offsetMs };
      }

      case "SET_TRACK_ENABLED": {
        const v = findVideoById(msg.videoId);
        const meta = v && videoRegistry.get(v);
        const t = meta && meta.engine && meta.engine.getTrack(msg.trackId);
        if (!t) throw new Error("Track not found");
        t.setEnabled(msg.enabled);
        await persistTrack(meta.id, t);
        return { enabled: t.enabled };
      }

      case "SET_INTERACTION_MODE":
        setInteractionMode(msg.enabled);
        return { ok: true };

      case "SNAP_OFFSET_NOW": {
        const v = findVideoById(msg.videoId);
        const meta = v && videoRegistry.get(v);
        if (!meta || !meta.engine) throw new Error("Not attached");
        meta.engine.snapOffsetToNow(msg.trackId);
        const t = meta.engine.getTrack(msg.trackId);
        if (t) await persistTrack(meta.id, t);
        return { ok: true };
      }

      case "GET_VIDEO_TRACKS": {
        const v = findVideoById(msg.videoId);
        const meta = v && videoRegistry.get(v);
        if (!meta || !meta.engine) return { tracks: [], videoDurationMs: null };
        return {
          videoDurationMs: isFinite(v.duration) ? Math.round(v.duration * 1000) : null,
          tracks: [...meta.engine.tracks.values()].map((t) => ({
            id: t.id,
            label: t.label,
            style: t.style,
            offsetMs: t.offsetMs,
            enabled: t.enabled,
            cuesCount: t.cues.length,
            durationMs: t.durationMs
          }))
        };
      }

      default:
        return { ignored: true };
    }
  }

  function flashHighlight(v) {
    const rect = v.getBoundingClientRect();
    const flash = document.createElement("div");
    flash.className = "mso-flash";
    flash.style.position = "fixed";
    flash.style.left = rect.left + "px";
    flash.style.top = rect.top + "px";
    flash.style.width = rect.width + "px";
    flash.style.height = rect.height + "px";
    document.body.appendChild(flash);
    setTimeout(() => flash.classList.add("mso-flash-out"), 30);
    setTimeout(() => flash.remove(), 900);
  }

  // Sayfa temizliği (SPA nav vs.) — mevcut video referansları kaybolursa temizle
  const cleanupTick = setInterval(() => {
    for (const [v, meta] of videoRegistry.entries()) {
      if (!document.contains(v)) {
        detachOverlayFromVideo(v);
        videoRegistry.delete(v);
      }
    }
  }, 3000);

  window.addEventListener("beforeunload", () => clearInterval(cleanupTick));
})();
