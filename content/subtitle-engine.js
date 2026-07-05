/*
 * Subtitle engine
 * Bir video elementine bir veya birden fazla altyazı "track"i bağlar.
 * Her track: kendi cue array'i + kendi ayarları (konum, boyut, font, renk, offset).
 * Render: requestAnimationFrame, ama DOM güncellemesi sadece "aktif cue değişti"ğinde.
 * Aramada binary search — 10.000 cue için bile microsaniyeler.
 */
(function (global) {
  "use strict";

  const DEFAULT_STYLE = Object.freeze({
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
    fontSize: 22,
    fontWeight: 600,
    color: "#ffffff",
    background: "rgba(0,0,0,0.72)",
    outline: "0 0 4px rgba(0,0,0,0.9)",
    paddingX: 12,
    paddingY: 6,
    align: "center", // left | center | right
    // position: yüzde olarak overlay (video) içinde
    x: 50, // %  (merkez)
    y: 85, // %  (dikey konum, üstten)
    // boyut: overlay genişliğinin yüzdesi olarak max width
    maxWidth: 80
  });

  function binarySearchCue(cues, timeMs) {
    let lo = 0,
      hi = cues.length - 1,
      ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const c = cues[mid];
      if (c.startMs <= timeMs) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (ans < 0) return null;
    const c = cues[ans];
    if (c.endMs >= timeMs) return c;
    return null;
  }

  class SubtitleTrack {
    constructor({ id, label, cues, style }) {
      this.id = id;
      this.label = label || "Track";
      this.cues = cues || [];
      this.offsetMs = 0;
      this.style = Object.assign({}, DEFAULT_STYLE, style || {});
      this.enabled = true;
      this._lastCue = null;
      this._el = null;
    }

    setStyle(patch) {
      this.style = Object.assign({}, this.style, patch);
      this._applyStyle();
    }

    setOffset(ms) {
      this.offsetMs = ms | 0;
      this._lastCue = null; // force re-render
    }

    setEnabled(v) {
      this.enabled = !!v;
      if (this._el) this._el.style.display = this.enabled ? "" : "none";
    }

    mount(container) {
      const el = document.createElement("div");
      el.className = "mso-track";
      el.dataset.trackId = this.id;
      const inner = document.createElement("div");
      inner.className = "mso-track-inner";
      el.appendChild(inner);
      // Sağ alt köşede resize kolu (sadece etkileşim modunda görünür/aktif; CSS yönetir)
      const handle = document.createElement("div");
      handle.className = "mso-resize";
      handle.dataset.dir = "se";
      el.appendChild(handle);
      this._el = el;
      this._inner = inner;
      this._handle = handle;
      this._applyStyle();
      container.appendChild(el);
    }

    unmount() {
      if (this._el && this._el.parentNode) this._el.parentNode.removeChild(this._el);
      this._el = null;
      this._inner = null;
    }

    _applyStyle() {
      if (!this._el) return;
      const s = this.style;
      const el = this._el;
      // konum: yüzde bazlı, transform ile hassas ortalama
      el.style.left = s.x + "%";
      el.style.top = s.y + "%";
      el.style.transform = "translate(-50%, -50%)";
      el.style.maxWidth = s.maxWidth + "%";
      el.style.textAlign = s.align;
      el.style.display = this.enabled ? "" : "none";

      const inner = this._inner;
      inner.style.fontFamily = s.fontFamily;
      inner.style.fontSize = s.fontSize + "px";
      inner.style.fontWeight = s.fontWeight;
      inner.style.color = s.color;
      inner.style.background = s.background;
      inner.style.padding = s.paddingY + "px " + s.paddingX + "px";
      inner.style.textShadow = s.outline;
    }

    update(timeMs) {
      if (!this.enabled || !this._inner) return;
      const t = timeMs - this.offsetMs;
      const cue = binarySearchCue(this.cues, t);
      if (cue === this._lastCue) return;
      this._lastCue = cue;
      if (cue) {
        // Cue text is already sanitized by parser; safe to inject as HTML for <i>/<b>/etc.
        this._inner.innerHTML = cue.text.replace(/\n/g, "<br>");
        this._el.style.visibility = "visible";
      } else {
        this._inner.textContent = "";
        this._el.style.visibility = "hidden";
      }
    }

    // Süreye göre en son cue'nun bitişi — video-uzunluk uyum uyarısı için
    get durationMs() {
      if (!this.cues.length) return 0;
      return this.cues[this.cues.length - 1].endMs;
    }
  }

  class SubtitleEngine {
    constructor(video, overlayEl) {
      this.video = video;
      this.overlayEl = overlayEl;
      this.tracks = new Map();
      this._raf = null;
      this._running = false;
      this._boundLoop = this._loop.bind(this);
    }

    addTrack(track) {
      this.tracks.set(track.id, track);
      track.mount(this.overlayEl);
      // Force initial render
      this._render();
    }

    removeTrack(id) {
      const t = this.tracks.get(id);
      if (!t) return;
      t.unmount();
      this.tracks.delete(id);
    }

    getTrack(id) {
      return this.tracks.get(id);
    }

    start() {
      if (this._running) return;
      this._running = true;
      this._loop();
    }

    stop() {
      this._running = false;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = null;
    }

    _loop() {
      if (!this._running) return;
      this._render();
      this._raf = requestAnimationFrame(this._boundLoop);
    }

    _render() {
      if (!this.video) return;
      const timeMs = (this.video.currentTime || 0) * 1000;
      for (const t of this.tracks.values()) t.update(timeMs);
    }

    // Aktif track'in offset'ini "şu andaki cue'yu şu ana eşitle" mantığıyla ayarla
    snapOffsetToNow(trackId) {
      const t = this.tracks.get(trackId);
      if (!t) return;
      const now = (this.video.currentTime || 0) * 1000;
      // Sadeleştirilmiş: en yakın cue'nun start'ını "şimdi" varsay
      let nearest = null;
      let minDist = Infinity;
      for (const c of t.cues) {
        const d = Math.abs(c.startMs - (now + t.offsetMs));
        if (d < minDist) {
          minDist = d;
          nearest = c;
        }
      }
      if (nearest) {
        t.setOffset(nearest.startMs - now);
      }
    }
  }

  global.MSO = global.MSO || {};
  global.MSO.SubtitleTrack = SubtitleTrack;
  global.MSO.SubtitleEngine = SubtitleEngine;
  global.MSO.DEFAULT_STYLE = DEFAULT_STYLE;
})(typeof globalThis !== "undefined" ? globalThis : this);
