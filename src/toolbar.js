/*
 * The floating toolbar above the DM message box. Features register tools in
 * IGX.tools before this file runs:
 *   { id, label, feature, icon: () => Node|string, panel?: () => Node, onClick?: () => void }
 */
(() => {
  "use strict";
  const { h, settings } = IGX;
  IGX.tools = IGX.tools || [];

  // "Your reactions": pinned emoji, first one is the double-click reaction.
  IGX.tools.push({
    id: "reaction",
    label: "Your reactions",
    feature: "reactions",
    icon: () => h("span", { class: "igx-emoji-icon" }, settings.emoji),
    panel: () => IGX.pinnedEditor({ pinned: settings.pinned, onChange: IGX.setPinned }),
  });

  const bar = h("div", { class: "igx-bar", role: "toolbar", "aria-label": "IG Web Plus" });
  let panel = null;
  let openId = null;

  function closePanel() {
    panel?.remove();
    panel = null;
    openId = null;
    bar.querySelectorAll("[aria-expanded]").forEach((b) => b.setAttribute("aria-expanded", "false"));
  }
  IGX.closePanel = closePanel;

  function openPanel(tool, btn) {
    if (openId === tool.id) return closePanel();
    closePanel();
    openId = tool.id;
    btn.setAttribute("aria-expanded", "true");
    panel = h("div", { class: "igx-panel", role: "dialog", "aria-label": tool.label }, tool.panel());
    IGX.root().appendChild(panel);
    placePanel();
  }

  function placePanel() {
    if (!panel) return;
    const r = bar.getBoundingClientRect();
    panel.style.right = `${Math.max(8, innerWidth - r.right)}px`;
    panel.style.bottom = `${innerHeight - r.top + 8}px`;
  }

  function render() {
    bar.replaceChildren(
      ...IGX.tools
        .filter((t) => settings[t.feature] !== false)
        .map((t) => {
          const b = h("button", {
            class: "igx-tool", title: t.label, "aria-label": t.label,
            "aria-expanded": t.panel ? String(openId === t.id) : null,
          }, t.icon());
          b.addEventListener("click", () => (t.panel ? openPanel(t, b) : (closePanel(), t.onClick())));
          return b;
        })
    );
  }
  IGX.renderToolbar = render;

  function place() {
    const c = settings.enabled && IGX.isDM() ? IGX.composer() : null;
    if (!c) { bar.hidden = true; closePanel(); return; }
    if (!bar.isConnected) IGX.root().appendChild(bar);
    bar.hidden = false;
    // The composer's visible pill is a few levels up from the contenteditable.
    let box = c;
    for (let i = 0; i < 4 && box.parentElement; i++) {
      box = box.parentElement;
      if (box.getBoundingClientRect().width > 260) break;
    }
    const r = box.getBoundingClientRect();
    bar.style.right = `${Math.max(8, innerWidth - r.right)}px`;
    bar.style.bottom = `${innerHeight - r.top + 8}px`;
    placePanel();
  }

  document.addEventListener("pointerdown", (e) => {
    if (panel && !panel.contains(e.target) && !bar.contains(e.target)) closePanel();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel) closePanel(); });

  IGX.ready.then(() => {
    render();
    IGX.onSettings(() => { render(); place(); });
    place();
    setInterval(place, 400);
    addEventListener("resize", place);
  });
})();
