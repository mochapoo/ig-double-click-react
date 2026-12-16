/*
 * Double-Click React for Instagram DMs
 *
 * How it works: Instagram web shows a small toolbar (with a "React" button)
 * next to a message while you hover it. On double-click we find that button
 * inside the hovered message, click it, then click the chosen emoji in the
 * reaction picker that pops up — exactly what you'd do by hand.
 *
 * Instagram's class names are obfuscated and change often, so everything here
 * keys off accessibility labels and roles instead.
 */
(() => {
  "use strict";

  const settings = { emoji: "❤️", enabled: true };
  const api = typeof chrome !== "undefined" && chrome.storage ? chrome : null;

  if (api) {
    api.storage.sync.get(settings, (s) => Object.assign(settings, s));
    api.storage.onChanged.addListener((changes) => {
      for (const [k, { newValue }] of Object.entries(changes)) settings[k] = newValue;
    });
  }

  // "React" in a few languages Instagram ships; matched against aria-label.
  const REACT_LABEL = /^(react|reaccionar|reagir|réagir|reagieren|reagisci|reageer|reaguj|tepki ver|反应|回應|リアクション|반응)/i;
  const LOG = "[IG double-click react]";
  let busy = false;

  const norm = (s) => (s || "").replace(/[︎️\s]/g, "");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isDM = () => location.pathname.startsWith("/direct/");

  function isVisible(el) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) !== 0;
  }

  function clickable(el) {
    return el.closest('[role="button"], button') || el;
  }

  function realClick(el) {
    const r = el.getBoundingClientRect();
    const opts = {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0,
    };
    el.dispatchEvent(new PointerEvent("pointerdown", { ...opts, pointerType: "mouse" }));
    el.dispatchEvent(new MouseEvent("mousedown", opts));
    el.dispatchEvent(new PointerEvent("pointerup", { ...opts, pointerType: "mouse" }));
    el.dispatchEvent(new MouseEvent("mouseup", opts));
    el.dispatchEvent(new MouseEvent("click", opts));
  }

  function hover(el) {
    const r = el.getBoundingClientRect();
    const opts = {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
    };
    for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]) {
      const Ctor = type.startsWith("pointer") ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ctor(type, { ...opts, bubbles: !type.endsWith("enter") }));
    }
  }

  /** Visible React buttons inside `root`. */
  function reactButtons(root) {
    return [...root.querySelectorAll("[aria-label]")]
      .filter((el) => REACT_LABEL.test(el.getAttribute("aria-label").trim()))
      .map(clickable)
      .filter(isVisible);
  }

  /** Climb from the double-clicked node to the nearest ancestor that holds a React button. */
  function findReactButton(target) {
    let el = target;
    for (let depth = 0; el && depth < 14; depth++, el = el.parentElement) {
      if (el === document.body || el.matches('[role="grid"], [role="main"], main')) break;
      const btns = reactButtons(el);
      if (btns.length) return btns[0];
    }
    return null;
  }

  /** Poll (via MutationObserver) until fn() returns something truthy, or time out. */
  function waitFor(fn, timeout = 1500) {
    return new Promise((resolve) => {
      const hit = fn();
      if (hit) return resolve(hit);
      const obs = new MutationObserver(() => {
        const v = fn();
        if (v) { obs.disconnect(); clearTimeout(t); resolve(v); }
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true });
      const t = setTimeout(() => { obs.disconnect(); resolve(fn() || null); }, timeout);
    });
  }

  /** Every clickable thing on the page that shows exactly `emoji`. */
  function emojiCandidates(emoji) {
    const want = norm(emoji);
    const out = new Set();
    for (const el of document.querySelectorAll('[role="button"], button, [role="menuitem"], [role="option"]')) {
      const text = norm(el.textContent);
      const img = el.querySelector("img[alt]");
      if (text === want || (img && norm(img.getAttribute("alt")) === want) || norm(el.getAttribute("aria-label")) === want) {
        out.add(el);
      }
    }
    for (const img of document.querySelectorAll("img[alt]")) {
      if (norm(img.getAttribute("alt")) === want) out.add(clickable(img));
    }
    return [...out].filter(isVisible);
  }

  async function react(target) {
    // 1. Find the hover toolbar's React button (hover is normally already active
    //    because the cursor is on the message; synthesize it if not).
    let btn = findReactButton(target);
    if (!btn) {
      let el = target;
      for (let i = 0; el && i < 8; i++, el = el.parentElement) hover(el);
      btn = await waitFor(() => findReactButton(target), 800);
    }
    if (!btn) {
      console.debug(LOG, "No React button near this element — not a message?");
      return false;
    }

    // 2. Open the picker, remembering which emoji buttons already existed
    //    (e.g. reaction chips under other messages) so we only click the new one.
    const before = new Set(emojiCandidates(settings.emoji));
    realClick(btn);

    const pick = await waitFor(() => {
      const fresh = emojiCandidates(settings.emoji).filter((el) => !before.has(el));
      return fresh[fresh.length - 1] || null;
    }, 1500);

    if (!pick) {
      console.warn(LOG, `Couldn't find ${settings.emoji} in the reaction picker. ` +
        "Pick one of Instagram's quick reactions in the extension popup.");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      return false;
    }

    // 3. React.
    realClick(pick);
    return true;
  }

  function burst(x, y) {
    const el = document.createElement("div");
    el.className = "igdcr-burst";
    el.textContent = settings.emoji;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  document.addEventListener(
    "dblclick",
    async (e) => {
      if (!settings.enabled || !isDM() || busy) return;
      const t = e.target instanceof Element ? e.target : e.target.parentElement;
      if (!t || t.closest('input, textarea, [contenteditable="true"], [role="textbox"]')) return;
      // Whether this is a message is decided by react(): no React button nearby → no-op.
      busy = true;
      const { clientX, clientY } = e;
      try {
        const ok = await react(t);
        if (ok) {
          window.getSelection()?.removeAllRanges();
          burst(clientX, clientY);
        }
      } catch (err) {
        console.warn(LOG, err);
      } finally {
        busy = false;
      }
    },
    true
  );
})();
