/*
 * "Your reactions" editor, like the mobile app's Customize screen:
 * a row of pinned emoji (the first one is the double-click reaction) and a
 * searchable emoji grid. Tap a slot, then tap an emoji to put it there.
 * Drag slots to reorder. Used by the toolbar panel and the extension popup.
 */
(() => {
  "use strict";
  const IGX = (window.IGX = window.IGX || {});
  const PIN_COUNT = 6;
  IGX.PIN_COUNT = PIN_COUNT;
  IGX.DEFAULT_PINNED = ["❤️", "😂", "😮", "😢", "😡", "👍"];

  /** Old versions stored one `emoji`; make sure it leads the pinned row. */
  IGX.normalizePinned = (pinned, emoji) => {
    let p = Array.isArray(pinned) && pinned.length ? pinned.slice(0, PIN_COUNT) : IGX.DEFAULT_PINNED.slice();
    if (emoji && emoji !== p[0]) p = [emoji, ...p.filter((e) => e !== emoji)].slice(0, PIN_COUNT);
    while (p.length < PIN_COUNT) p.push(IGX.DEFAULT_PINNED.find((e) => !p.includes(e)) || "❤️");
    return p;
  };

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "class") n.className = v;
      else n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k);
    return n;
  }

  /**
   * @param {{ pinned: string[], onChange: (pinned: string[]) => void }} opts
   * @returns {HTMLElement}
   */
  IGX.pinnedEditor = ({ pinned, onChange }) => {
    let pins = pinned.slice();
    let selected = 0;
    let dragFrom = null;

    const slots = el("div", { class: "igx-pe-slots", role: "listbox", "aria-label": "Pinned reactions" });
    const makeDefault = el("button", { class: "igx-pe-link", type: "button" }, "Make default");
    const search = el("input", {
      class: "igx-pe-search", type: "search", placeholder: "Search emoji", "aria-label": "Search emoji",
      autocomplete: "off", spellcheck: "false",
    });
    const grid = el("div", { class: "igx-pe-grid" });
    const status = el("div", { class: "igx-pe-status", "aria-live": "polite" });

    function commit(next, msg) {
      pins = next;
      onChange(pins.slice());
      renderSlots();
      if (msg) status.textContent = msg;
    }

    function renderSlots() {
      slots.replaceChildren(
        ...pins.map((e, i) => {
          const b = el("button", {
            class: "igx-pe-slot", type: "button", role: "option", draggable: "true",
            "aria-selected": String(i === selected),
            "aria-label": `${i === 0 ? "Default reaction" : `Pinned reaction ${i + 1}`}: ${e}`,
            title: i === 0 ? "Default — used when you double-click" : "Click, then pick an emoji to replace it",
            onclick: () => { selected = i; renderSlots(); search.focus(); },
            onkeydown: (ev) => {
              if (!ev.altKey || !["ArrowLeft", "ArrowRight"].includes(ev.key)) return;
              ev.preventDefault();
              const j = i + (ev.key === "ArrowLeft" ? -1 : 1);
              if (j < 0 || j >= pins.length) return;
              move(i, j);
              slots.children[j]?.focus();
            },
            ondragstart: (ev) => { dragFrom = i; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", e); b.classList.add("igx-pe-dragging"); },
            ondragend: () => { dragFrom = null; slots.querySelectorAll(".igx-pe-over, .igx-pe-dragging").forEach((n) => n.classList.remove("igx-pe-over", "igx-pe-dragging")); },
            ondragover: (ev) => { if (dragFrom != null) { ev.preventDefault(); b.classList.add("igx-pe-over"); } },
            ondragleave: () => b.classList.remove("igx-pe-over"),
            ondrop: (ev) => { ev.preventDefault(); if (dragFrom != null && dragFrom !== i) move(dragFrom, i); },
          }, el("span", { class: "igx-pe-glyph" }, e));
          if (i === 0) b.append(el("span", { class: "igx-pe-badge" }, "Default"));
          return b;
        })
      );
      makeDefault.hidden = selected === 0;
    }

    function move(from, to) {
      const next = pins.slice();
      const [e] = next.splice(from, 1);
      next.splice(to, 0, e);
      if (selected === from) selected = to;
      commit(next, to === 0 ? `${e} is now your double-click reaction` : "");
    }

    makeDefault.addEventListener("click", () => move(selected, 0));

    function choose(e) {
      const next = pins.slice();
      const at = next.indexOf(e);
      if (at === selected) return;
      if (at >= 0) next[at] = next[selected]; // already pinned elsewhere: swap
      next[selected] = e;
      commit(next, selected === 0 ? `${e} is now your double-click reaction` : `Pinned ${e}`);
    }

    function cell(x) {
      return el("button", {
        class: "igx-pe-emoji", type: "button", title: x.name || x.e, "aria-label": x.name || x.e,
        "aria-pressed": String(pins.includes(x.e)),
        onclick: () => choose(x.e),
      }, x.e);
    }

    function renderGrid() {
      const q = search.value;
      const E = IGX.emoji;
      if (!q.trim()) {
        grid.replaceChildren(
          ...E.categories.map((c) => el("div", {},
            el("div", { class: "igx-pe-cat" }, c.name),
            el("div", { class: "igx-pe-cells" }, E.list.slice(c.start, c.end).map(cell))))
        );
        return;
      }
      const hits = E.search(q);
      grid.replaceChildren(
        hits.length
          ? el("div", { class: "igx-pe-cells" }, hits.map(cell))
          : el("p", { class: "igx-pe-empty" }, "No matches. You can also paste any emoji here.")
      );
    }

    let t = 0;
    search.addEventListener("input", () => { clearTimeout(t); t = setTimeout(renderGrid, 60); });
    search.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      clearTimeout(t);
      renderGrid(); // don't pick from a grid that hasn't caught up with the last keystroke
      const first = grid.querySelector(".igx-pe-emoji");
      if (first) first.click();
    });

    renderSlots();
    renderGrid();

    return el("div", { class: "igx-pe" },
      el("div", { class: "igx-pe-head" },
        el("span", { class: "igx-pe-title" }, "Your reactions"),
        makeDefault),
      slots,
      el("p", { class: "igx-pe-hint" }, "The first one is your double-click reaction. Tap a slot, then pick an emoji. Drag to reorder."),
      status,
      search,
      grid);
  };
})();
