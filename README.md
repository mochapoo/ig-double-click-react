# Double-Click React for Instagram DMs

Double-click any message on instagram.com/direct to react to it. ❤️ is the default.

## Install (Chrome, Edge, Brave, Arc)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick this `ig-double-click-react` folder.
4. Open or reload https://www.instagram.com/direct/ and double-click a message.

## Use

- **Double-click a message** to react. Double-click it again to remove the reaction, the same as Instagram's toggle.
- **Click the toolbar icon** to change the reaction (❤️ 😂 😮 😢 😡 👍) or turn the extension off.
- Double-clicking in the message box still selects text as normal.

## How it works

When you hover a message, Instagram shows a **React** button next to it. On double-click, the extension clicks that button and then picks your emoji from the picker, just as you would by hand. It does not use any private API. It only finds elements by their accessibility labels, because Instagram's CSS class names are scrambled and change often.

## Troubleshooting

If nothing happens, open DevTools → Console and look for lines starting with `[IG double-click react]`.

- *"No React button near this element"*: Instagram probably renamed the button. Update `REACT_LABEL` in `content.js` to match the hover button's `aria-label`.
- *"Couldn't find ❤️ in the reaction picker"*: choose one of the six quick reactions in the popup.
