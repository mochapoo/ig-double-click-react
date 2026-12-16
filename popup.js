const DEFAULTS = { enabled: true, emoji: "❤️", reactions: true, themes: true, stickers: true, doodles: true, themeDebug: false };
const QUICK = ["❤️", "😂", "😮", "😢", "😡", "👍", "🔥", "😍", "👏", "🙏"];

const grid = document.getElementById("grid");
const custom = document.getElementById("custom");

chrome.storage.sync.get(DEFAULTS, (s) => {
  for (const box of document.querySelectorAll("input[data-key]")) {
    box.checked = s[box.dataset.key];
    box.onchange = () => chrome.storage.sync.set({ [box.dataset.key]: box.checked });
  }
  renderGrid(s.emoji);
});

function renderGrid(current) {
  grid.replaceChildren(
    ...QUICK.map((e) => {
      const b = document.createElement("button");
      b.textContent = e;
      b.title = `React with ${e}`;
      b.setAttribute("aria-pressed", String(e === current));
      b.onclick = () => { chrome.storage.sync.set({ emoji: e }); renderGrid(e); };
      return b;
    })
  );
  custom.value = QUICK.includes(current) ? "" : current;
}

custom.onkeydown = (e) => {
  const v = custom.value.trim();
  if (e.key === "Enter" && v) { chrome.storage.sync.set({ emoji: v }); renderGrid(v); }
};
