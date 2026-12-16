// Instagram's quick-reaction row — these are always in the picker.
const EMOJIS = ["❤️", "😂", "😮", "😢", "😡", "👍"];

const grid = document.getElementById("grid");
const enabled = document.getElementById("enabled");

chrome.storage.sync.get({ emoji: "❤️", enabled: true }, (s) => {
  enabled.checked = s.enabled;
  for (const e of EMOJIS) {
    const b = document.createElement("button");
    b.textContent = e;
    b.title = `React with ${e}`;
    b.setAttribute("aria-pressed", String(e === s.emoji));
    b.onclick = () => {
      chrome.storage.sync.set({ emoji: e });
      grid.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    };
    grid.appendChild(b);
  }
});

enabled.onchange = () => chrome.storage.sync.set({ enabled: enabled.checked });
