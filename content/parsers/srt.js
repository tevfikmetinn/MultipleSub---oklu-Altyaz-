/*
 * SRT parser
 * Girdi: raw metin (string)
 * Çıktı: [{ startMs, endMs, text }] — startMs'e göre artan
 *
 * Yaygın gerçek dünya bozukluklarına karşı toleranslı:
 *  - BOM
 *  - CRLF / LF karışık
 *  - Numaralandırma eksik / bozuk
 *  - Zaman ayracı "," yerine "."
 *  - Fazla boş satır
 *  - HTML etiketleri (i, b, u, font) — korunur, XSS için sanitize edilir
 */
(function (global) {
  "use strict";

  const TIME_RE =
    /(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})/;

  function toMs(h, m, s, ms) {
    return (
      parseInt(h, 10) * 3600000 +
      parseInt(m, 10) * 60000 +
      parseInt(s, 10) * 1000 +
      parseInt((ms + "000").slice(0, 3), 10)
    );
  }

  // Very small allowlist-based sanitizer for inline SRT markup.
  // Keeps <i>, <b>, <u>, <font color="..."> only; strips everything else.
  function sanitize(text) {
    const tmp = document.createElement("template");
    tmp.innerHTML = text;
    const walk = (node) => {
      const children = Array.from(node.childNodes);
      for (const c of children) {
        if (c.nodeType === Node.ELEMENT_NODE) {
          const tag = c.tagName.toLowerCase();
          if (["i", "b", "u", "em", "strong", "br"].includes(tag)) {
            // ok, but strip attributes
            for (const attr of Array.from(c.attributes)) c.removeAttribute(attr.name);
            walk(c);
          } else if (tag === "font") {
            const color = c.getAttribute("color");
            for (const attr of Array.from(c.attributes)) c.removeAttribute(attr.name);
            if (color && /^#?[0-9a-zA-Z]{3,20}$/.test(color)) {
              c.setAttribute("color", color);
            }
            walk(c);
          } else {
            // unwrap unknown tag: replace with its children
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

  function parseSRT(raw) {
    if (typeof raw !== "string") return [];
    // strip BOM
    if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
    raw = raw.replace(/\r\n?/g, "\n");
    const lines = raw.split("\n");
    const cues = [];
    let i = 0;
    while (i < lines.length) {
      // skip empty lines / index-only lines until we find a time line
      let timeMatch = null;
      while (i < lines.length) {
        const l = lines[i];
        timeMatch = l && l.match(TIME_RE);
        if (timeMatch) break;
        i++;
      }
      if (!timeMatch) break;
      const startMs = toMs(timeMatch[1], timeMatch[2], timeMatch[3], timeMatch[4]);
      const endMs = toMs(timeMatch[5], timeMatch[6], timeMatch[7], timeMatch[8]);
      i++;
      // collect until blank line or next time line
      const buf = [];
      while (i < lines.length && lines[i].trim() !== "" && !TIME_RE.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      const text = buf.join("\n").trim();
      if (text) {
        cues.push({ startMs, endMs, text: sanitize(text) });
      }
    }
    cues.sort((a, b) => a.startMs - b.startMs);
    return cues;
  }

  global.MSO = global.MSO || {};
  global.MSO.parseSRT = parseSRT;
})(typeof globalThis !== "undefined" ? globalThis : this);
