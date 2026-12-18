/*
 * Shared state and helpers for every IG Web Plus feature.
 * All content scripts share one isolated world, so features talk through window.IGX.
 */
(() => {
  "use strict";
  const IGX = (window.IGX = window.IGX || {});
  const hasChrome = typeof chrome !== "undefined" && chrome.storage;

  // ---------- settings (chrome.storage.sync) ----------
  const DEFAULTS = {
    enabled: true,
    emoji: "❤️", // always pinned[0]; kept for older versions
    pinned: IGX.DEFAULT_PINNED,
    reactions: true,
    themes: true,
    stickers: true,
    doodles: true,
  };
  const settings = { ...DEFAULTS };
  const listeners = new Set();
  IGX.settings = settings;
  IGX.onSettings = (fn) => listeners.add(fn);
  const notify = (patch) => listeners.forEach((fn) => fn(patch));

  IGX.ready = new Promise((resolve) => {
    if (!hasChrome) return resolve();
    chrome.storage.sync.get(DEFAULTS, (s) => {
      Object.assign(settings, s);
      const pinned = IGX.normalizePinned(s.pinned, s.emoji);
      if (pinned.join() !== String(s.pinned) || pinned[0] !== s.emoji) {
        Object.assign(settings, { pinned, emoji: pinned[0] });
        chrome.storage.sync.set({ pinned, emoji: pinned[0] });
      }
      resolve();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync") return;
      const patch = {};
      for (const [k, { newValue }] of Object.entries(changes)) patch[k] = settings[k] = newValue;
      notify(patch);
    });
  });

  IGX.set = (patch) => {
    Object.assign(settings, patch);
    if (hasChrome) chrome.storage.sync.set(patch);
    notify(patch);
  };
  /** The first pinned emoji is the double-click reaction. */
  IGX.setPinned = (pinned) => IGX.set({ pinned, emoji: pinned[0] });

  // ---------- larger local data (chrome.storage.local) ----------
  IGX.local = {
    get(key, fallback) {
      return new Promise((resolve) => {
        if (hasChrome) chrome.storage.local.get({ [key]: fallback }, (r) => resolve(r[key]));
        else {
          try { resolve(JSON.parse(localStorage.getItem("igx:" + key)) ?? fallback); }
          catch { resolve(fallback); }
        }
      });
    },
    set(key, value) {
      if (hasChrome) chrome.storage.local.set({ [key]: value });
      else localStorage.setItem("igx:" + key, JSON.stringify(value));
    },
  };

  // ---------- small helpers ----------
  IGX.LOG = "[IG Web Plus]";
  IGX.norm = (s) => (s || "").replace(/[︎️\s]/g, "");
  IGX.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  IGX.isDM = () => location.pathname.startsWith("/direct/");
  IGX.threadId = () => (location.pathname.match(/^\/direct\/t\/([^/]+)/) || [])[1] || null;

  IGX.isVisible = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) !== 0;
  };

  IGX.clickable = (el) => el.closest('[role="button"], button') || el;

  const pointerOpts = (el, extra = {}) => {
    const r = el.getBoundingClientRect();
    return {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, ...extra,
    };
  };

  IGX.realClick = (el) => {
    const o = pointerOpts(el);
    el.dispatchEvent(new PointerEvent("pointerdown", { ...o, pointerType: "mouse" }));
    el.dispatchEvent(new MouseEvent("mousedown", o));
    el.dispatchEvent(new PointerEvent("pointerup", { ...o, pointerType: "mouse" }));
    el.dispatchEvent(new MouseEvent("mouseup", o));
    el.dispatchEvent(new MouseEvent("click", o));
  };

  IGX.hover = (el) => {
    const o = pointerOpts(el);
    for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]) {
      const Ctor = type.startsWith("pointer") ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ctor(type, { ...o, bubbles: !type.endsWith("enter") }));
    }
  };

  /** Resolve with fn()'s first truthy value, re-checking on DOM changes; null on timeout. */
  IGX.waitFor = (fn, timeout = 1500) =>
    new Promise((resolve) => {
      const hit = fn();
      if (hit) return resolve(hit);
      const obs = new MutationObserver(() => {
        const v = fn();
        if (v) { obs.disconnect(); clearTimeout(t); resolve(v); }
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true });
      const t = setTimeout(() => { obs.disconnect(); resolve(fn() || null); }, timeout);
    });

  /** Tiny DOM builder: h("div", {class: "x", onclick}, child, "text"). */
  IGX.h = (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c);
    return el;
  };

  // ---------- Instagram DOM landmarks ----------
  /** The DM message box. */
  IGX.composer = () =>
    [...document.querySelectorAll('[role="textbox"][contenteditable="true"], div[contenteditable="true"]')]
      .filter(IGX.isVisible)
      .pop() || null;

  /** Whether IG is in dark mode (read from the page, not the OS). */
  IGX.isDark = () => {
    const bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
    if (!bg) return matchMedia("(prefers-color-scheme: dark)").matches;
    const [r, g, b] = bg.map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  };

  /** One extension-owned root so our UI never collides with IG's. */
  IGX.root = () => {
    let r = document.getElementById("igx-root");
    if (!r) {
      r = IGX.h("div", { id: "igx-root", class: "igx-root" });
      document.body.appendChild(r);
    }
    r.toggleAttribute("data-dark", IGX.isDark());
    return r;
  };

  IGX.toast = (msg, ms = 2600) => {
    const t = IGX.h("div", { class: "igx-toast", role: "status" }, msg);
    IGX.root().appendChild(t);
    setTimeout(() => t.classList.add("igx-out"), ms);
    setTimeout(() => t.remove(), ms + 400);
  };

  // ---------- sending images (stickers, doodles) ----------
  const SEND_LABEL = /^(send|enviar|envoyer|senden|invia|verstuur|wyślij|gönder|发送|傳送|送信|보내기)$/i;

  function findSendButton() {
    const c = IGX.composer();
    const scope = c?.closest("form") || c?.parentElement?.parentElement?.parentElement?.parentElement || document;
    return (
      [...scope.querySelectorAll('[role="button"], button')].find(
        (b) => IGX.isVisible(b) && (SEND_LABEL.test(b.textContent.trim()) || SEND_LABEL.test(b.getAttribute("aria-label") || ""))
      ) || null
    );
  }

  /**
   * Attach an image to the open chat and send it.
   * Tries IG's own photo input, then a synthetic drop, then a synthetic paste.
   * Auto-sends only when the message box was empty, so a half-typed message is never sent by surprise.
   */
  IGX.attachAndSend = async (blob, name = "image.png") => {
    const composer = IGX.composer();
    if (!composer) { IGX.toast("Open a chat first"); return false; }
    const wasEmpty = !composer.textContent.trim();
    const file = new File([blob], name, { type: blob.type || "image/png" });
    const dt = new DataTransfer();
    dt.items.add(file);

    const input = [...document.querySelectorAll('input[type="file"]')]
      .filter((i) => !i.closest(".igx-root") && /image|\*/.test(i.accept || "*"))
      .pop();

    if (input) {
      input.files = dt.files;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      const o = { bubbles: true, cancelable: true, dataTransfer: dt };
      composer.dispatchEvent(new DragEvent("dragenter", o));
      composer.dispatchEvent(new DragEvent("dragover", o));
      const handled = !composer.dispatchEvent(new DragEvent("drop", o));
      if (!handled) {
        composer.focus();
        composer.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
      }
    }

    if (!wasEmpty) { IGX.toast("Attached — press Enter to send"); return true; }
    const send = await IGX.waitFor(findSendButton, 2500);
    if (send) { IGX.realClick(send); return true; }
    IGX.toast("Attached — press Enter to send");
    return true;
  };

  /** Render a canvas to a PNG blob. */
  IGX.canvasBlob = (canvas) => new Promise((r) => canvas.toBlob(r, "image/png"));
})();
