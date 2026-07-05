/*
 * Popup logic — content script ile mesajlaşarak videoları listeler,
 * altyazı yükler, ayarları yönetir.
 */
(function () {
  "use strict";
  const api = window.browser || window.chrome;

  const state = {
    tabId: null,
    videos: [],
    selectedVideoId: null,
    tracks: [],
    settings: { uiLang: "tr", darkMode: true },
    i18n: {}
  };

  // ---------- i18n ----------
  async function loadI18n(lang) {
    const url = api.runtime.getURL("i18n/" + lang + ".json");
    const res = await fetch(url);
    state.i18n = await res.json();
    document.documentElement.lang = lang;
    applyI18n(document);
  }
  function applyI18n(root) {
    for (const el of root.querySelectorAll("[data-i18n]")) {
      const key = el.dataset.i18n;
      if (state.i18n[key]) el.textContent = state.i18n[key];
    }
    for (const el of root.querySelectorAll("[data-i18n-placeholder]")) {
      const key = el.dataset.i18nPlaceholder;
      if (state.i18n[key]) el.setAttribute("placeholder", state.i18n[key]);
    }
    for (const el of root.querySelectorAll("[data-i18n-aria]")) {
      const key = el.dataset.i18nAria;
      if (state.i18n[key]) el.setAttribute("aria-label", state.i18n[key]);
    }
  }
  function t(key, vars) {
    let s = state.i18n[key] || key;
    if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
    return s;
  }

  // ---------- tema ----------
  function applyTheme(t) {
    document.body.classList.toggle("theme-dark", t !== "light");
    document.body.classList.toggle("theme-light", t === "light");
  }

  // ---------- tab & messaging ----------
  async function activeTab() {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async function sendToTab(msg) {
    if (!state.tabId) return { ok: false, error: "no tab" };
    try {
      return await api.tabs.sendMessage(state.tabId, msg);
    } catch (e) {
      return { ok: false, error: (e && e.message) || String(e) };
    }
  }

  // ---------- render: videos ----------
  async function refreshVideos() {
    const res = await sendToTab({ type: "LIST_VIDEOS" });
    if (!res || !res.ok) {
      renderVideos([]);
      return;
    }
    state.videos = res.data || [];
    renderVideos(state.videos);
    if (state.selectedVideoId && !state.videos.find((v) => v.id === state.selectedVideoId)) {
      state.selectedVideoId = null;
      document.getElementById("tracksBlock").classList.add("hidden");
    }
  }

  function renderVideos(videos) {
    const list = document.getElementById("videosList");
    list.innerHTML = "";
    if (!videos.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = t("noVideos");
      list.appendChild(empty);
      return;
    }
    for (const v of videos) {
      const item = document.createElement("div");
      item.className = "video-item" + (v.id === state.selectedVideoId ? " selected" : "");
      const left = document.createElement("div");
      const title = document.createElement("div");
      title.className = "title";
      title.textContent = v.title || "video";
      if (v.attached) {
        const tag = document.createElement("span");
        tag.className = "attached-tag";
        tag.textContent = t("attached");
        title.appendChild(tag);
      }
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent =
        v.width + "×" + v.height + (v.duration ? " · " + fmtDur(v.duration) : "");
      left.appendChild(title);
      left.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "actions";

      const hi = document.createElement("button");
      hi.className = "chip";
      hi.textContent = t("highlight");
      hi.onclick = async (e) => {
        e.stopPropagation();
        await sendToTab({ type: "HIGHLIGHT_VIDEO", videoId: v.id });
      };

      const at = document.createElement("button");
      at.className = "chip primary";
      at.textContent = v.attached ? t("detach") : t("attach");
      at.onclick = async (e) => {
        e.stopPropagation();
        if (v.attached) {
          await sendToTab({ type: "DETACH_VIDEO", videoId: v.id });
          if (state.selectedVideoId === v.id) {
            state.selectedVideoId = null;
            document.getElementById("tracksBlock").classList.add("hidden");
          }
        } else {
          await sendToTab({ type: "ATTACH_VIDEO", videoId: v.id });
          state.selectedVideoId = v.id;
          document.getElementById("tracksBlock").classList.remove("hidden");
          await refreshTracks();
        }
        await refreshVideos();
      };

      actions.appendChild(hi);
      actions.appendChild(at);
      item.appendChild(left);
      item.appendChild(actions);

      item.onclick = async () => {
        state.selectedVideoId = v.id;
        renderVideos(state.videos);
        if (v.attached) {
          document.getElementById("tracksBlock").classList.remove("hidden");
          await refreshTracks();
        }
      };
      list.appendChild(item);
    }
  }

  function fmtDur(sec) {
    sec = Math.round(sec);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h) return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    return m + ":" + String(s).padStart(2, "0");
  }

  // ---------- render: tracks ----------
  async function refreshTracks() {
    if (!state.selectedVideoId) return;
    const res = await sendToTab({ type: "GET_VIDEO_TRACKS", videoId: state.selectedVideoId });
    if (!res || !res.ok) return;
    state.tracks = (res.data && res.data.tracks) || [];
    renderTracks();
  }

  function renderTrackMeta(el, tr) {
    let s = t("cuesLoaded", { count: tr.cuesCount });
    if (tr.offsetMs) s += " · " + (tr.offsetMs > 0 ? "+" : "") + tr.offsetMs + "ms";
    el.textContent = s;
  }

  function renderTracks() {
    const list = document.getElementById("tracksList");
    list.innerHTML = "";
    const tpl = document.getElementById("tplTrackRow");
    for (const tr of state.tracks) {
      const row = tpl.content.firstElementChild.cloneNode(true);
      applyI18n(row);
      row.classList.toggle("disabled", !tr.enabled);
      row.dataset.trackId = tr.id;

      const label = row.querySelector(".track-label");
      label.value = tr.label || "";
      label.onchange = async () => {
        tr.label = label.value;
        // storage'a yansıması add_track / persistTrack aracılığıyla — burada re-send için ayrı bir mesaj eklenebilir, MVP'de skip
      };

      const metaEl = row.querySelector(".track-meta");
      renderTrackMeta(metaEl, tr);

      const enBtn = row.querySelector(".toggle-enabled");
      enBtn.textContent = tr.enabled ? t("disable") : t("enable");
      enBtn.onclick = async () => {
        const nv = !tr.enabled;
        await sendToTab({
          type: "SET_TRACK_ENABLED",
          videoId: state.selectedVideoId,
          trackId: tr.id,
          enabled: nv
        });
        tr.enabled = nv;
        renderTracks();
      };

      const stBtn = row.querySelector(".toggle-style");
      stBtn.textContent = t("editStyle");
      const stylePanel = row.querySelector(".track-style");
      stBtn.onclick = () => stylePanel.classList.toggle("hidden");

      const rmBtn = row.querySelector(".remove");
      rmBtn.title = t("removeTrack");
      rmBtn.onclick = async () => {
        await sendToTab({
          type: "REMOVE_TRACK",
          videoId: state.selectedVideoId,
          trackId: tr.id
        });
        await refreshTracks();
      };

      // style form doldur
      const s = tr.style || {};
      const q = (sel) => row.querySelector(sel);
      q(".fontFamily").value = s.fontFamily || "";
      q(".fontSize").value = s.fontSize || 22;
      q(".fontWeight").value = s.fontWeight || 600;
      q(".color").value = normalizeColorForInput(s.color);
      q(".align").value = s.align || "center";
      q(".posX").value = s.x != null ? s.x : 50;
      q(".posY").value = s.y != null ? s.y : 85;
      q(".maxWidth").value = s.maxWidth != null ? s.maxWidth : 80;
      q(".bgAlpha").value = parseBgAlpha(s.background);
      q(".outline").value = mapOutlineFromCss(s.outline);
      q(".offset").value = tr.offsetMs || 0;

      const patchAndSend = async (patch) => {
        await sendToTab({
          type: "SET_TRACK_STYLE",
          videoId: state.selectedVideoId,
          trackId: tr.id,
          style: patch
        });
        Object.assign(tr.style, patch);
      };

      q(".fontFamily").onchange = () => patchAndSend({ fontFamily: q(".fontFamily").value });
      q(".fontSize").onchange = () => patchAndSend({ fontSize: parseInt(q(".fontSize").value, 10) });
      q(".fontWeight").onchange = () =>
        patchAndSend({ fontWeight: parseInt(q(".fontWeight").value, 10) });
      q(".color").onchange = () => patchAndSend({ color: q(".color").value });
      q(".align").onchange = () => patchAndSend({ align: q(".align").value });
      q(".posX").oninput = () => patchAndSend({ x: parseInt(q(".posX").value, 10) });
      q(".posY").oninput = () => patchAndSend({ y: parseInt(q(".posY").value, 10) });
      q(".maxWidth").oninput = () => patchAndSend({ maxWidth: parseInt(q(".maxWidth").value, 10) });
      q(".bgAlpha").oninput = () =>
        patchAndSend({ background: composeBg(parseInt(q(".bgAlpha").value, 10)) });
      q(".outline").onchange = () => patchAndSend({ outline: mapOutlineToCss(q(".outline").value) });

      q(".offset").onchange = async () => {
        const ms = parseInt(q(".offset").value, 10) || 0;
        await sendToTab({
          type: "SET_TRACK_OFFSET",
          videoId: state.selectedVideoId,
          trackId: tr.id,
          offsetMs: ms
        });
        tr.offsetMs = ms;
        renderTrackMeta(row.querySelector(".track-meta"), tr);
      };
      q(".snapNow").onclick = async () => {
        await sendToTab({
          type: "SNAP_OFFSET_NOW",
          videoId: state.selectedVideoId,
          trackId: tr.id
        });
        await refreshTracks();
      };

      list.appendChild(row);
    }
  }

  function normalizeColorForInput(c) {
    if (!c) return "#ffffff";
    if (c.startsWith("#")) return c.length === 4 ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
    return "#ffffff";
  }
  function parseBgAlpha(bg) {
    if (!bg) return 72;
    const m = bg.match(/rgba?\([^)]+,\s*([0-9.]+)\s*\)/);
    if (m) return Math.round(parseFloat(m[1]) * 100);
    return 72;
  }
  function composeBg(pct) {
    return "rgba(0,0,0," + (pct / 100).toFixed(2) + ")";
  }
  function mapOutlineFromCss(css) {
    if (!css || css === "none") return "none";
    if (css.includes("8px")) return "strong";
    if (css.includes("glow") || css.includes("rgba(139")) return "glow";
    if (css.includes("4px")) return "soft";
    return "soft";
  }
  function mapOutlineToCss(kind) {
    switch (kind) {
      case "none":
        return "none";
      case "soft":
        return "0 0 4px rgba(0,0,0,0.9)";
      case "strong":
        return "0 0 8px rgba(0,0,0,1), 0 0 2px rgba(0,0,0,1)";
      case "glow":
        return "0 0 8px rgba(139,92,246,0.9), 0 0 2px rgba(0,0,0,0.9)";
    }
    return "0 0 4px rgba(0,0,0,0.9)";
  }

  // ---------- dosya yükleme ----------
  async function onFilesSelected(files) {
    if (!state.selectedVideoId) {
      showMsg(t("noVideos"), "warn");
      return;
    }
    const msgs = document.getElementById("messages");
    msgs.innerHTML = "";
    for (const f of files) {
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      if (ext !== "srt" && ext !== "vtt") {
        showMsg(f.name + ": " + t("invalidFile"), "warn");
        continue;
      }
      const raw = await readFileAsText(f);
      const res = await sendToTab({
        type: "ADD_TRACK",
        videoId: state.selectedVideoId,
        raw,
        format: ext,
        label: f.name.replace(/\.[^.]+$/, "")
      });
      if (!res || !res.ok) {
        let errMsg = t("invalidFile");
        if (res && res.error) {
          errMsg = /no cues/i.test(res.error) ? t("noCues") : res.error;
        }
        showMsg(f.name + ": " + errMsg, "warn");
        continue;
      }
      const d = res.data;
      showMsg(f.name + ": " + t("cuesLoaded", { count: d.cuesCount }), "ok");
    }
    await refreshTracks();
  }

  // UTF-8 ile oku, replacement char (�) görürsen windows-1254'e düş
  // (Türkçe altyazı sitelerinin çoğu hâlâ bu kodlamayı kullanıyor)
  async function readFileAsText(file) {
    const buf = await file.arrayBuffer();
    const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    if (utf8.indexOf("�") === -1) return utf8;
    try {
      return new TextDecoder("windows-1254").decode(buf);
    } catch (_) {
      try {
        return new TextDecoder("iso-8859-9").decode(buf);
      } catch (_) {
        return utf8;
      }
    }
  }

  function showMsg(text, kind) {
    const el = document.createElement("div");
    el.className = "msg " + (kind || "info");
    el.textContent = text;
    document.getElementById("messages").appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  // ---------- ayarlar ekranı ----------
  function showView(name) {
    document.getElementById("viewMain").classList.toggle("hidden", name !== "main");
    document.getElementById("viewSettings").classList.toggle("hidden", name !== "settings");
  }

  async function loadSettings() {
    const r = await api.storage.local.get("settings");
    state.settings = Object.assign({ uiLang: "tr", darkMode: true }, (r && r.settings) || {});
    document.getElementById("langSel").value = state.settings.uiLang;
    document.getElementById("themeSel").value = state.settings.darkMode ? "dark" : "light";
    applyTheme(state.settings.darkMode ? "dark" : "light");
    await loadI18n(state.settings.uiLang);
  }

  async function saveSettings() {
    await api.storage.local.set({ settings: state.settings });
  }

  // ---------- init ----------
  async function init() {
    await loadSettings();

    const tab = await activeTab();
    state.tabId = tab ? tab.id : null;

    document.getElementById("btnSettings").onclick = () => showView("settings");
    document.getElementById("btnBack").onclick = () => showView("main");

    document.getElementById("langSel").onchange = async (e) => {
      state.settings.uiLang = e.target.value;
      await saveSettings();
      await loadI18n(state.settings.uiLang);
      await refreshVideos();
      await refreshTracks();
    };
    document.getElementById("themeSel").onchange = async (e) => {
      state.settings.darkMode = e.target.value === "dark";
      await saveSettings();
      applyTheme(e.target.value);
    };

    document.getElementById("fileInput").addEventListener("change", async (e) => {
      const files = [...e.target.files];
      e.target.value = "";
      await onFilesSelected(files);
    });

    document.getElementById("editModeToggle").addEventListener("change", async (e) => {
      await sendToTab({ type: "SET_INTERACTION_MODE", enabled: e.target.checked });
    });

    await refreshVideos();
  }

  init().catch((e) => {
    console.error("[MSO popup]", e);
  });
})();
