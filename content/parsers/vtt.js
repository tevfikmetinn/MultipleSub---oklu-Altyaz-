/*
 * WebVTT parser (minimal, MVP kapsamlı)
 * Girdi: raw metin (string)
 * Çıktı: [{ startMs, endMs, text }]
 *
 * Notlar:
 *  - NOTE / STYLE / REGION blokları atlanır
 *  - Cue ID satırı isteğe bağlı
 *  - Cue setting'leri (position, align vs.) MVP'de yok sayılır — kullanıcı zaten UI'dan konumlandırıyor
 *  - <c>, <v>, <lang> gibi VTT inline etiketleri sadeleştirilir
 */
(function (global) {
  "use strict";

  const TIME_RE =
    /(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})/;

  function toMs(h, m, s, ms) {
    return (
      parseInt(h || "0", 10) * 3600000 +
      parseInt(m, 10) * 60000 +
      parseInt(s, 10) * 1000 +
      parseInt(ms, 10)
    );
  }

  function stripVttTags(text) {
    // Remove <00:00:00.000> timestamp cues used by karaoke-style vtt
    text = text.replace(/<\d{2}:\d{2}:\d{2}\.\d{3}>/g, "");
    // Convert <c.classname>...</c> and <v speaker>...</v> to spans (safely)
    // Simplest safe path: strip the wrapper and keep inner text
    text = text.replace(/<\/?(?:c|v|lang)(?:\.[^>]*)?(?:\s[^>]*)?>/gi, "");
    return text;
  }

  function sanitize(text) {
    text = stripVttTags(text);
    const tmp = document.createElement("template");
    tmp.innerHTML = text;
    const walk = (node) => {
      const children = Array.from(node.childNodes);
      for (const c of children) {
        if (c.nodeType === Node.ELEMENT_NODE) {
          const tag = c.tagName.toLowerCase();
          if (["i", "b", "u", "em", "strong", "br"].includes(tag)) {
            for (const attr of Array.from(c.attributes)) c.removeAttribute(attr.name);
            walk(c);
          } else {
            const parent = c.parentNode;
            while (c.firstChild) parent.insertBefore(c.firstChild, c);
            parent.removeChild(c);
          }
        } else if (c.nodeType === Node.COMMENT_NODE) {
          c.parentNode.removeChild(c);
        }
      }
    };
    walk(tmp.content);
    return tmp.innerHTML;
  }

  function parseVTT(raw) {
    if (typeof raw !== "string") return [];
    if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
    raw = raw.replace(/\r\n?/g, "\n");
    const blocks = raw.split(/\n\n+/);
    const cues = [];
    // Skip header block if it starts with WEBVTT
    let start = 0;
    if (blocks.length && /^WEBVTT/i.test(blocks[0].trim())) start = 1;
    for (let b = start; b < blocks.length; b++) {
      const block = blocks[b].trim();
      if (!block) continue;
      if (/^(NOTE|STYLE|REGION)\b/i.test(block)) continue;
      const lines = block.split("\n");
      let timeIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (TIME_RE.test(lines[i])) {
          timeIdx = i;
          break;
        }
      }
      if (timeIdx < 0) continue;
      const m = lines[timeIdx].match(TIME_RE);
      const startMs = toMs(m[1], m[2], m[3], m[4]);
      const endMs = toMs(m[5], m[6], m[7], m[8]);
      const text = lines.slice(timeIdx + 1).join("\n").trim();
      if (text) cues.push({ startMs, endMs, text: sanitize(text) });
    }
    cues.sort((a, b) => a.startMs - b.startMs);
    return cues;
  }

  global.MSO = global.MSO || {};
  global.MSO.parseVTT = parseVTT;
})(typeof globalThis !== "undefined" ? globalThis : this);
