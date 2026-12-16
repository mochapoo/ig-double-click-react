/*
 * Chat themes: give each chat its own look on Instagram web.
 *
 * Instagram's website never receives a chat's theme (the thread data it loads
 * has no theme fields), so themes can't be mirrored from the app. Instead you
 * pick a theme per chat — a preset or your own two colours — and it's
 * remembered for that chat. Your sent bubbles get the theme's gradient (fixed
 * to the viewport, like the app), and the chat gets an optional tinted
 * background. Only you see it.
 */
(() => {
  "use strict";
  const { h, settings } = IGX;

  const PRESETS = [
    { name: "Sunset", gradient: ["#ff7a59", "#ff4f8b", "#a94bff"], background: "#1f1020" },
    { name: "Ocean", gradient: ["#00c6ff", "#0072ff"], background: "#07182b" },
    { name: "Lime", gradient: ["#a8e063", "#2fb86a"], background: "#0d1f12" },
    { name: "Candy", gradient: ["#ff9ad5", "#ff6fa8"], background: "#2a1220" },
    { name: "Grape", gradient: ["#8e5cff", "#4b2bd6"], background: "#140e2b" },
    { name: "Ember", gradient: ["#ffb347", "#ff5e3a"], background: "#2a130a" },
    { name: "Mono", gradient: ["#5a5a5a", "#1c1c1c"], background: null },
    { name: "Mint", gradient: ["#43e8c3", "#1fa2ff"], background: "#08211f" },
  ];

  let themes = {}; // threadId -> { gradient: [..], background: string|null, name? }

  const key = (t) => JSON.stringify([t.gradient, t.background || null]);
  const gradientCss = (g) => (g.length === 1 ? `linear-gradient(${g[0]}, ${g[0]})` : `linear-gradient(180deg, ${g.join(", ")})`);

  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /** Light backgrounds for light mode: mix the dark preset background towards white. */
  function backgroundFor(t) {
    if (!t.background) return null;
    if (IGX.isDark()) return t.background;
    const base = t.gradient[0];
    return `color-mix(in srgb, ${base} 10%, #ffffff)`;
  }

  function setTheme(value) {
    const id = IGX.threadId();
    if (!id) return;
    if (value) themes[id] = value;
    else delete themes[id];
    IGX.local.set("igxChatThemes", themes);
    apply(true);
  }

  // ---------- finding Instagram's bubbles ----------
  function hsl(str) {
    const m = str.match(/\d+(\.\d+)?/g);
    if (!m || (m[3] !== undefined && Number(m[3]) === 0)) return null;
    const [r, g, b] = m.slice(0, 3).map((n) => Number(n) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    const hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: hue * 60, s, l };
  }

  /**
   * Sent bubbles are the only rounded, strongly coloured blocks in a chat:
   * received ones are neutral grey. (Instagram's own colour has moved from
   * #3797F0 to #4A5DF9 before, so match "saturated", not one exact colour.)
   */
  function isSentBubble(el) {
    const cs = getComputedStyle(el);
    const c = hsl(cs.backgroundColor);
    if (!c || c.s < 0.45 || c.l < 0.25 || c.l > 0.8) return false;
    if (parseFloat(cs.borderTopLeftRadius) < 10) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 28 && r.height >= 24;
  }

  /** The scrolling list of messages in the open chat. */
  function messagePane() {
    const msg = document.querySelector('[role="main"] [role="group"] article, [role="main"] [role="row"]') ||
      document.querySelector('[aria-label^="React to message" i]');
    let el = msg;
    while (el && el !== document.body) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) return el;
      el = el.parentElement;
    }
    return null;
  }

  function markBubbles(root) {
    if (!root) return;
    const list = root.matches?.("div") ? [root, ...root.querySelectorAll("div")] : root.querySelectorAll("div");
    for (const el of list) {
      if (el.hasAttribute("data-igx-out") || el.closest(".igx-root")) continue;
      if (isSentBubble(el)) el.setAttribute("data-igx-out", "");
    }
  }

  // ---------- painting ----------
  let observer = null;
  let pending = new Set();
  let flushTimer = 0;
  let lastPane = null;

  function watch(pane) {
    observer?.disconnect();
    observer = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) pending.add(n);
      clearTimeout(flushTimer);
      flushTimer = setTimeout(() => {
        const nodes = [...pending];
        pending = new Set();
        nodes.forEach((n) => n.isConnected && markBubbles(n));
      }, 120);
    });
    observer.observe(pane, { childList: true, subtree: true });
  }

  function apply(force = false) {
    const html = document.documentElement;
    const id = IGX.threadId();
    const t = settings.enabled && settings.themes && id ? themes[id] : null;
    html.classList.toggle("igx-theme-on", !!t);
    if (!t) { observer?.disconnect(); lastPane = null; return; }

    html.style.setProperty("--igx-grad", gradientCss(t.gradient));
    const mid = t.gradient[Math.floor(t.gradient.length / 2)];
    html.style.setProperty("--igx-bubble-text", luminance(mid) > 0.45 ? "#111" : "#fff");
    const bg = backgroundFor(t);
    html.classList.toggle("igx-theme-bg", !!bg);
    if (bg) html.style.setProperty("--igx-bg", bg);

    const pane = messagePane();
    if (!pane) return;
    if (pane !== lastPane || force) {
      document.querySelectorAll("[data-igx-pane]").forEach((p) => p !== pane && p.removeAttribute("data-igx-pane"));
      pane.setAttribute("data-igx-pane", "");
      lastPane = pane;
      markBubbles(pane);
      watch(pane);
    }
  }

  // Instagram is a single-page app: re-apply when the chat changes or the list re-renders.
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) { lastPath = location.pathname; lastPane = null; }
    else if (lastPane && !lastPane.isConnected) lastPane = null;
    apply();
  }, 600);

  // ---------- toolbar menu ----------
  function swatch(t, label, pressed, onclick) {
    return h("button", {
      class: "igx-swatch", title: label, "aria-label": label, "aria-pressed": String(pressed),
      style: { backgroundImage: gradientCss(t.gradient) }, onclick,
    });
  }

  function panel() {
    const current = themes[IGX.threadId()] || null;
    const rerender = () => document.querySelector(".igx-panel")?.replaceChildren(panel());
    const pick = (t) => { setTheme(t); rerender(); };

    const c1 = h("input", { type: "color", class: "igx-color-input", value: current?.gradient?.[0] || "#ff7a59", "aria-label": "Top colour" });
    const c2 = h("input", { type: "color", class: "igx-color-input", value: current?.gradient?.at(-1) || "#a94bff", "aria-label": "Bottom colour" });
    const bgBox = h("input", { type: "checkbox", checked: current ? !!current.background : true, "aria-label": "Tint the chat background" });
    const applyCustom = () => pick({ name: "Custom", gradient: [c1.value, c2.value], background: bgBox.checked ? darken(c1.value) : null });

    return h("div", {},
      h("div", { class: "igx-panel-title" }, "Chat theme"),
      h("div", { class: "igx-theme-status" },
        current
          ? [h("span", { class: "igx-mini-swatch", style: { backgroundImage: gradientCss(current.gradient) } }), `${current.name || "Custom"} — just for this chat`]
          : "No theme for this chat"),
      h("div", { class: "igx-swatches" },
        PRESETS.map((p) => swatch(p, p.name, !!current && key(current) === key(p), () => pick(p)))),
      h("div", { class: "igx-subtitle" }, "Your own colours"),
      h("div", { class: "igx-row igx-wrap" },
        c1, c2,
        h("label", { class: "igx-check" }, bgBox, "Tint background"),
        h("button", { class: "igx-chip", onclick: applyCustom }, "Apply")),
      current ? h("button", { class: "igx-chip igx-block", onclick: () => pick(null) }, "Remove theme") : null,
      h("p", { class: "igx-hint" }, "Only you see this. Instagram's website doesn't receive the themes set in the app, so they can't be copied over."));
  }

  /** A deep version of a colour for the dark-mode chat background. */
  function darken(hex) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c * 0.14 + 10));
    return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
  }

  (IGX.tools = IGX.tools || []).push({
    id: "theme",
    label: "Chat theme",
    feature: "themes",
    icon: () => h("span", { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg>' }),
    panel,
  });

  IGX.ready.then(async () => {
    themes = await IGX.local.get("igxChatThemes", {});
    IGX.onSettings(() => apply(true));
    apply(true);
  });

  IGX.themes = { apply, setTheme, get all() { return themes; } };
})();
