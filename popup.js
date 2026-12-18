const IGX = window.IGX;
const DEFAULTS = { enabled: true, emoji: "❤️", pinned: IGX.DEFAULT_PINNED, reactions: true, themes: true, stickers: true, doodles: true };

chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const box of document.querySelectorAll("input[data-key]")) {
    box.checked = s[box.dataset.key];
    box.onchange = () => chrome.storage.sync.set({ [box.dataset.key]: box.checked });
  }
  const pinned = IGX.normalizePinned(s.pinned, s.emoji);
  document.getElementById("reactions").append(
    IGX.pinnedEditor({ pinned, onChange: (p) => chrome.storage.sync.set({ pinned: p, emoji: p[0] }) })
  );
});
