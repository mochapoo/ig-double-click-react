/*
 * Double-click a message to react.
 *
 * Instagram shows a "React" button beside a message while you hover it. On
 * double-click we click that button, then the chosen emoji in the picker —
 * what you'd do by hand. Everything keys off aria-labels and roles, because
 * Instagram's class names are obfuscated and change often.
 */
(() => {
  "use strict";
  const { settings } = IGX;

  // "React" in a few languages Instagram ships; matched against aria-label.
  const REACT_LABEL = /^(react|reaccionar|reagir|réagir|reagieren|reagisci|reageer|reaguj|tepki ver|反应|回應|リアクション|반응)/i;
  let busy = false;

  function reactButtons(root) {
    return [...root.querySelectorAll("[aria-label]")]
      .filter((el) => REACT_LABEL.test(el.getAttribute("aria-label").trim()))
      .map(IGX.clickable)
      .filter(IGX.isVisible);
  }

  /** Climb from the double-clicked node to the nearest ancestor holding a React button. */
  function findReactButton(target) {
    let el = target;
    for (let depth = 0; el && depth < 14; depth++, el = el.parentElement) {
      if (el === document.body || el.matches('[role="grid"], [role="main"], main')) break;
      const btns = reactButtons(el);
      if (btns.length) return btns[0];
    }
    return null;
  }

  /** Every visible clickable thing showing exactly `emoji`. */
  function emojiCandidates(emoji) {
    const want = IGX.norm(emoji);
    const out = new Set();
    for (const el of document.querySelectorAll('[role="button"], button, [role="menuitem"], [role="option"]')) {
      if (el.closest(".igx-root")) continue;
      const img = el.querySelector("img[alt]");
      if (
        IGX.norm(el.textContent) === want ||
        (img && IGX.norm(img.getAttribute("alt")) === want) ||
        IGX.norm(el.getAttribute("aria-label")) === want
      ) out.add(el);
    }
    for (const img of document.querySelectorAll("img[alt]")) {
      if (!img.closest(".igx-root") && IGX.norm(img.getAttribute("alt")) === want) out.add(IGX.clickable(img));
    }
    return [...out].filter(IGX.isVisible);
  }

  async function react(target) {
    let btn = findReactButton(target);
    if (!btn) {
      let el = target;
      for (let i = 0; el && i < 8; i++, el = el.parentElement) IGX.hover(el);
      btn = await IGX.waitFor(() => findReactButton(target), 800);
    }
    if (!btn) return false; // not a message

    // Remember emoji buttons that already existed (reaction chips under other
    // messages) so we only click the one in the newly opened picker.
    const before = new Set(emojiCandidates(settings.emoji));
    IGX.realClick(btn);

    const pick = await IGX.waitFor(() => {
      const fresh = emojiCandidates(settings.emoji).filter((el) => !before.has(el));
      return fresh[fresh.length - 1] || null;
    }, 1500);

    if (!pick) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      IGX.toast(`${settings.emoji} isn't in your quick reactions — pick another in the ♥ menu`);
      return false;
    }
    IGX.realClick(pick);
    return true;
  }

  function burst(x, y) {
    const el = IGX.h("div", { class: "igx-burst", style: { left: `${x}px`, top: `${y}px` } }, settings.emoji);
    IGX.root().appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  document.addEventListener(
    "dblclick",
    async (e) => {
      if (!settings.enabled || !settings.reactions || !IGX.isDM() || busy) return;
      const t = e.target instanceof Element ? e.target : e.target.parentElement;
      if (!t || t.closest('.igx-root, input, textarea, [contenteditable="true"], [role="textbox"]')) return;

      busy = true;
      const { clientX, clientY } = e;
      try {
        if (await react(t)) {
          window.getSelection()?.removeAllRanges();
          burst(clientX, clientY);
        }
      } catch (err) {
        console.warn(IGX.LOG, err);
      } finally {
        busy = false;
      }
    },
    true
  );
})();
