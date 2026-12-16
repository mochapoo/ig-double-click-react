/*
 * Chat themes: show the theme a chat has in the Instagram app.
 *
 * page-hook.js reports theme colours it finds in Instagram's own data. We
 * match them to the open chat by thread id and paint your sent bubbles with
 * the theme's gradient (fixed to the viewport, like the app does) and the
 * chat background with its background colour, if it has one.
 *
 * If a theme can't be tied to a chat automatically, the theme menu lists the
 * themes seen recently so you can pin one to the chat, plus a few presets.
 * Everything is local: the other person's view never changes.
 */
(() => {
  "use strict";
  const { h, settings } = IGX;

  const PRESETS = [
    { name: "Sunset", gradient: ["#ff7a59", "#ff4f8b", "#a94bff"] },
    { name: "Ocean", gradient: ["#00c6ff", "#0072ff"] },
    { name: "Lime", gradient: ["#a8e063", "#2fb86a"] },
    { name: "Candy", gradient: ["#ff9ad5", "#ff6fa8"] },
    { name: "Grape", gradient: ["#8e5cff", "#4b2bd6"] },
    { name: "Ember", gradient: ["#ffb347", "#ff5e3a"] },
    { name: "Mono", gradient: ["#3a3a3a", "#111111"] },
    { name: "Mint", gradient: ["#43e8c3", "#1fa2ff"] },
  ];

  let detected = {};   // threadId -> { gradient, background, at }
  let overrides = {};  // threadId -> "off" | { gradient, background, name? }
  let recent = [];     // themes seen but not tied to a chat
  const MAX_DETECTED = 400;

  const key = (t) => JSON.stringify([t.gradient, t.background || null]);

  // ---------- receive themes from the page hook ----------
  window.addEventListener("message", (e) => {
    if (e.source !== window || e.data?.__igx !== "theme") return;
    const { gradient, background, ids, sample, key: k } = e.data;
    if (!gradient?.length && !background) return;
    const theme = { gradient: gradient?.length ? gradient : [background], background: gradient?.length ? background : null, at: Date.now() };

    if (settings.themeDebug) console.log(IGX.LOG, "theme found", { key: k, ids, theme, sample });

    const current = IGX.threadId();
    const matched = ids.some((id) => id === current);
    for (const id of ids) detected[id] = theme;
    trimDetected();
    IGX.local.set("igxThemes", detected);

    if (!matched) {
      recent = [theme, ...recent.filter((t) => key(t) !== key(theme))].slice(0, 6);
    }
    apply();
  });

  function trimDetected() {
    const entries = Object.entries(detected);
    if (entries.length <= MAX_DETECTED) return;
    entries.sort((a, b) => b[1].at - a[1].at);
    detected = Object.fromEntries(entries.slice(0, MAX_DETECTED));
  }

  // ---------- choosing the theme for the open chat ----------
  function themeFor(id) {
    if (!id) return null;
    const o = overrides[id];
    if (o === "off") return null;
    if (o && typeof o === "object") return o;
    return detected[id] || null;
  }

  function setOverride(value) {
    const id = IGX.threadId();
    if (!id) return;
    if (value == null) delete overrides[id];
    else overrides[id] = value;
    IGX.local.set("igxThemeOverrides", overrides);
    apply();
  }

  const gradientCss = (t) =>
    t.gradient.length === 1
      ? `linear-gradient(${t.gradient[0]}, ${t.gradient[0]})`
      : `linear-gradient(180deg, ${t.gradient.join(", ")})`;

  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // ---------- painting ----------
  function rgbToHsl(str) {
    const m = str.match(/\d+(\.\d+)?/g);
    if (!m || (m[3] !== undefined && Number(m[3]) === 0)) return null;
    const [r, g, b] = m.slice(0, 3).map((n) => Number(n) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: hue * 60, s, l };
  }

  /** Instagram's sent-message bubbles are its brand blue. */
  function isSentBubble(el) {
    const cs = getComputedStyle(el);
    const hsl = rgbToHsl(cs.backgroundColor);
    return !!hsl && hsl.h >= 195 && hsl.h <= 232 && hsl.s > 0.55 && hsl.l > 0.35 && hsl.l < 0.72 &&
      parseFloat(cs.borderTopLeftRadius) >= 8;
  }

  function messageArea() {
    return document.querySelector('[role="main"] [role="grid"]') || document.querySelector('[role="grid"]') ||
      document.querySelector('[role="main"]');
  }

  function markBubbles(root) {
    if (!root) return;
    const list = root.matches?.("div") ? [root, ...root.querySelectorAll("div")] : root.querySelectorAll("div");
    for (const el of list) {
      if (el.hasAttribute("data-igx-out") || el.closest(".igx-root")) continue;
      if (isSentBubble(el)) el.setAttribute("data-igx-out", "");
    }
  }

  function markPane(area) {
    document.querySelectorAll("[data-igx-pane]").forEach((p) => p.removeAttribute("data-igx-pane"));
    let el = area;
    while (el && el !== document.body) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll") { el.setAttribute("data-igx-pane", ""); return; }
      el = el.parentElement;
    }
    area?.setAttribute("data-igx-pane", "");
  }

  let observer = null;
  let pending = new Set();
  let flushTimer = 0;

  function watch(area) {
    observer?.disconnect();
    if (!area) return;
    observer = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) pending.add(n);
      clearTimeout(flushTimer);
      flushTimer = setTimeout(() => {
        const nodes = [...pending];
        pending = new Set();
        nodes.forEach(markBubbles);
      }, 120);
    });
    observer.observe(area, { childList: true, subtree: true });
  }

  let lastArea = null;
  let active = null;

  function apply() {
    const html = document.documentElement;
    const t = settings.enabled && settings.themes && IGX.isDM() ? themeFor(IGX.threadId()) : null;
    active = t;
    html.classList.toggle("igx-theme-on", !!t);
    if (!t) { observer?.disconnect(); lastArea = null; return; }

    html.style.setProperty("--igx-grad", gradientCss(t));
    const avg = t.gradient[Math.floor(t.gradient.length / 2)];
    html.style.setProperty("--igx-bubble-text", luminance(avg) > 0.45 ? "#111" : "#fff");
    html.classList.toggle("igx-theme-bg", !!t.background);
    if (t.background) html.style.setProperty("--igx-bg", t.background);

    const area = messageArea();
    if (area !== lastArea) {
      lastArea = area;
      markPane(area);
      markBubbles(area);
      watch(area);
    }
  }

  // Re-apply when the user switches chats (IG is a single-page app).
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) { lastPath = location.pathname; lastArea = null; }
    apply();
  }, 700);

  // ---------- toolbar menu ----------
  function swatch(t, label, pressed, onclick) {
    return h("button", {
      class: "igx-swatch", title: label, "aria-label": label, "aria-pressed": String(pressed),
      style: { backgroundImage: gradientCss(t) }, onclick,
    });
  }

  function panel() {
    const id = IGX.threadId();
    const o = overrides[id];
    const found = detected[id];
    const mode = o === "off" ? "off" : o && typeof o === "object" ? "custom" : "auto";
    const rerender = () => { const p = document.querySelector(".igx-panel"); p?.replaceChildren(panel()); };

    return h("div", {},
      h("div", { class: "igx-panel-title" }, "Chat theme"),
      h("div", { class: "igx-theme-status" },
        found
          ? [h("span", { class: "igx-mini-swatch", style: { backgroundImage: gradientCss(found) } }), "Theme from Instagram found"]
          : "No Instagram theme found for this chat yet"),
      h("div", { class: "igx-seg" },
        h("button", { "aria-pressed": String(mode === "auto"), onclick: () => { setOverride(null); rerender(); } }, "Instagram's"),
        h("button", { "aria-pressed": String(mode === "off"), onclick: () => { setOverride("off"); rerender(); } }, "Off")),
      recent.length
        ? [h("div", { class: "igx-subtitle" }, "Seen recently — tap to use for this chat"),
           h("div", { class: "igx-swatches" }, recent.map((t, i) =>
             swatch(t, `Recent theme ${i + 1}`, mode === "custom" && key(o) === key(t), () => { setOverride({ gradient: t.gradient, background: t.background }); rerender(); })))]
        : null,
      h("div", { class: "igx-subtitle" }, "Presets"),
      h("div", { class: "igx-swatches" }, PRESETS.map((p) =>
        swatch(p, p.name, mode === "custom" && key(o) === key({ gradient: p.gradient, background: null }),
          () => { setOverride({ gradient: p.gradient, background: null }); rerender(); }))),
      h("p", { class: "igx-hint" }, "Only you see this. Turn on theme debug in the extension popup if Instagram's theme isn't picked up."));
  }

  (IGX.tools = IGX.tools || []).push({
    id: "theme",
    label: "Chat theme",
    feature: "themes",
    icon: () => h("span", { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg>' }),
    panel,
  });

  IGX.ready.then(async () => {
    // Merge: themes may already have arrived while storage was loading.
    detected = { ...(await IGX.local.get("igxThemes", {})), ...detected };
    overrides = await IGX.local.get("igxThemeOverrides", {});
    IGX.onSettings(apply);
    apply();
  });

  IGX.themes = { apply, get active() { return active; } };
})();
