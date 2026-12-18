/*
 * Double-click a message to react.
 *
 * Instagram shows a "React" button beside a message while you hover it. On
 * double-click we click that button, then the chosen emoji in the picker —
 * what you'd do by hand. If the emoji isn't one of Instagram's quick
 * reactions, we open its full emoji picker ("+") and search for it there. Everything keys off aria-labels and roles, because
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

  /** Every visible clickable thing showing exactly `emoji` (inside `scope` if given). */
  function emojiCandidates(emoji, scope = document) {
    const want = IGX.norm(emoji);
    const out = new Set();
    for (const el of scope.querySelectorAll('[role="button"], button, [role="menuitem"], [role="option"]')) {
      if (el.closest(".igx-root")) continue;
      const img = el.querySelector("img[alt]");
      if (
        IGX.norm(el.textContent) === want ||
        (img && IGX.norm(img.getAttribute("alt")) === want) ||
        IGX.norm(el.getAttribute("aria-label")) === want
      ) out.add(el);
    }
    for (const img of scope.querySelectorAll("img[alt]")) {
      if (!img.closest(".igx-root") && IGX.norm(img.getAttribute("alt")) === want) out.add(IGX.clickable(img));
    }
    return [...out].filter(IGX.isVisible);
  }

  const newDialogs = (before) =>
    [...document.querySelectorAll('[role="dialog"]')].filter((d) => !before.has(d) && IGX.isVisible(d));

  /** The full emoji picker's search box, if open. */
  const pickerSearch = () =>
    [...document.querySelectorAll('input[name="igdEmojiSearch"], input[type="search"][aria-label*="emoji" i], input[placeholder*="emoji" i]')]
      .find(IGX.isVisible) || null;

  /** Type into a React-controlled input. */
  function typeInto(input, text) {
    input.focus();
    input._valueTracker?.setValue("");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, text);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  }

  /** Search queries to try in Instagram's picker for `emoji`, most specific first. */
  function queriesFor(emoji) {
    const x = IGX.emoji?.find(emoji);
    if (!x) return [];
    const words = x.name.split(/[\s-]+/).filter((w) => w.length > 2 && !/^(face|with|and|the)$/.test(w));
    return [...new Set([x.name, ...words.sort((a, b) => b.length - a.length)])];
  }

  /** Fallback: open Instagram's full picker from the quick bar and search there. */
  async function pickFromFullPicker(emoji, quickBar) {
    const more = [...quickBar.querySelectorAll('[role="button"], button')]
      .filter((b) => IGX.isVisible(b) && !IGX.norm(b.textContent) && b.querySelector("svg"))
      .pop();
    if (!more) return null;
    IGX.realClick(more);
    const input = await IGX.waitFor(pickerSearch, 1500);
    if (!input) return null;
    let scope = input;
    for (let i = 0; i < 10 && scope.parentElement; i++) {
      scope = scope.parentElement;
      if (scope.matches('[role="dialog"]')) break;
    }
    const inPicker = () => emojiCandidates(emoji, scope)[0] || null;
    for (const q of queriesFor(emoji)) {
      typeInto(input, q);
      const hit = await IGX.waitFor(inPicker, 900);
      if (hit) return hit;
    }
    return inPicker();
  }

  /** Close whatever menu Instagram left open. Its pickers ignore synthetic Escape, so click outside too. */
  function dismiss() {
    document.activeElement?.blur?.();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
      document.body.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window, clientX: 1, clientY: 1 }));
  }

  async function react(target) {
    let btn = findReactButton(target);
    if (!btn) {
      let el = target;
      for (let i = 0; el && i < 8; i++, el = el.parentElement) IGX.hover(el);
      btn = await IGX.waitFor(() => findReactButton(target), 800);
    }
    if (!btn) return false; // not a message

    const emoji = settings.emoji;
    // Remember emoji buttons and menus that already existed (reaction chips
    // under other messages) so we only click inside the newly opened picker.
    const before = new Set(emojiCandidates(emoji));
    const dialogsBefore = new Set(document.querySelectorAll('[role="dialog"]'));
    IGX.realClick(btn);

    const fresh = () => emojiCandidates(emoji).filter((el) => !before.has(el)).pop() || null;
    let pick = await IGX.waitFor(() => fresh() || (newDialogs(dialogsBefore).length ? "menu" : null), 1500);
    if (pick === "menu") pick = await IGX.waitFor(fresh, 250);

    if (!pick) {
      const quickBar = newDialogs(dialogsBefore).pop();
      if (quickBar) pick = await pickFromFullPicker(emoji, quickBar);
    }
    if (!pick) {
      dismiss();
      IGX.toast(`Couldn't find ${emoji} in Instagram's emoji picker — pin a different one first`);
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
