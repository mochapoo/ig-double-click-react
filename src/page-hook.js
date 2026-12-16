/*
 * Runs in Instagram's own page (MAIN world) at document_start.
 *
 * Instagram's website receives each chat's theme from the server even though
 * it doesn't draw it. This hook reads (never changes) the JSON that Instagram
 * already downloads — fetch, XHR and WebSocket messages — looks for objects
 * that describe a theme (a "theme" key holding colours), and passes what it
 * finds to the extension with window.postMessage. Nothing leaves the browser.
 */
(() => {
  "use strict";
  if (window.__igxHook) return;
  window.__igxHook = true;

  const MAX_TEXT = 4_000_000;
  const THEME_KEY = /theme/i;
  const COLOR_KEY = /colou?r|gradient|fallback|background|tint/i;
  const BG_KEY = /background|wallpaper/i;
  const ID_KEY = /^(thread_?(id|key|fbid|v2_id)|threadkey|threadid|thread_fbid|ig_?thread_?id|thread_v2_id|id|pk|fbid)$/i;
  const seen = new Set();

  function parseColor(v) {
    if (typeof v === "number" && Number.isFinite(v)) {
      if (v > 0xffffff || v < 0) return "#" + ((v >>> 0) & 0xffffff).toString(16).padStart(6, "0");
      return null; // small numbers are too ambiguous to be colours
    }
    if (typeof v !== "string") return null;
    const s = v.trim().replace(/^(#|0x)/i, "");
    if (/^[0-9a-f]{6}$/i.test(s)) return "#" + s.toLowerCase();
    if (/^[0-9a-f]{8}$/i.test(s)) return "#" + s.slice(2).toLowerCase(); // ARGB
    const m = v.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (m) return "#" + m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
    return null;
  }

  /** Colours under `node`, split into gradient vs background by key name. */
  function collect(node, out = { gradient: [], background: [] }, key = "", depth = 0) {
    if (depth > 4 || node == null) return out;
    if (Array.isArray(node)) {
      for (const v of node) collect(v, out, key, depth + 1);
    } else if (typeof node === "object") {
      for (const [k, v] of Object.entries(node)) collect(v, out, k, depth + 1);
    } else if (COLOR_KEY.test(key)) {
      const c = parseColor(node);
      if (c) (BG_KEY.test(key) ? out.background : out.gradient).push(c);
    }
    return out;
  }

  function idsOf(obj) {
    const ids = [];
    for (const [k, v] of Object.entries(obj)) {
      if (ID_KEY.test(k) && (typeof v === "string" || typeof v === "number") && String(v).length >= 4) ids.push(String(v));
    }
    return ids;
  }

  function report(found) {
    const sig = JSON.stringify([found.ids, found.gradient, found.background]);
    if (seen.has(sig)) return;
    seen.add(sig);
    window.postMessage({ __igx: "theme", ...found }, location.origin);
  }

  function walk(node, ancestors, budget) {
    if (budget.n-- <= 0 || node == null) return;
    if (typeof node === "string") {
      const s = node.trimStart();
      if (s.length > 40 && (s[0] === "{" || s[0] === "[")) {
        try { walk(JSON.parse(s), ancestors, budget); } catch {}
      }
      return;
    }
    if (typeof node !== "object") return;
    if (Array.isArray(node)) { for (const v of node) walk(v, ancestors, budget); return; }

    const own = idsOf(node);
    const chain = [...ancestors.slice(-4), own];
    for (const [k, v] of Object.entries(node)) {
      if (THEME_KEY.test(k) && v != null) {
        const colors = typeof v === "object" ? collect(v) : collect({ [k]: v });
        // also catch flattened shapes like { theme_gradient_colors: [...] }
        if (colors.gradient.length || colors.background.length) {
          report({
            key: k,
            gradient: [...new Set(colors.gradient)].slice(0, 6),
            background: colors.background[0] || null,
            ids: [...new Set(chain.flat())],
            sample: safeSample(node),
          });
        }
      }
      walk(v, chain, budget);
    }
  }

  function safeSample(obj) {
    try { return JSON.stringify(obj).slice(0, 600); } catch { return ""; }
  }

  function scanText(text) {
    if (typeof text !== "string" || text.length > MAX_TEXT || !/theme/i.test(text)) return;
    const clean = text.replace(/^for \(;;\);/, "");
    const budget = { n: 300_000 };
    try { walk(JSON.parse(clean), [], budget); return; } catch {}
    // newline-delimited JSON (streamed GraphQL)
    for (const line of clean.split("\n")) {
      const l = line.trim();
      if (l && (l[0] === "{" || l[0] === "[")) { try { walk(JSON.parse(l), [], budget); } catch {} }
    }
  }

  function scanBinary(buf) {
    try {
      const text = new TextDecoder().decode(buf);
      if (!/theme/i.test(text)) return;
      const i = text.indexOf("{");
      if (i >= 0) scanText(text.slice(i));
    } catch {}
  }

  const later = (fn) => (window.requestIdleCallback || setTimeout)(fn);

  // fetch
  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const type = res.headers.get("content-type") || "";
      if (/json|javascript|text/.test(type)) res.clone().text().then((t) => later(() => scanText(t)), () => {});
    } catch {}
    return res;
  };

  // XHR
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...args) {
    this.addEventListener("load", () => {
      try {
        if (this.responseType === "" || this.responseType === "text") later(() => scanText(this.responseText));
        else if (this.responseType === "json") later(() => walk(this.response, [], { n: 300_000 }));
      } catch {}
    });
    return origOpen.apply(this, args);
  };

  // WebSocket (Instagram's realtime sync)
  const OrigWS = window.WebSocket;
  window.WebSocket = new Proxy(OrigWS, {
    construct(target, args) {
      const ws = new target(...args);
      ws.addEventListener("message", (e) => {
        const d = e.data;
        if (typeof d === "string") later(() => scanText(d));
        else if (d instanceof ArrayBuffer) later(() => scanBinary(d));
        else if (d instanceof Blob && d.size < MAX_TEXT) d.arrayBuffer().then((b) => later(() => scanBinary(b)));
      });
      return ws;
    },
  });
})();
