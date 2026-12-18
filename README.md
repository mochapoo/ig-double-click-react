# IG Web Plus

A Chrome extension that makes Instagram web DMs nicer to use:

- **Double-click to react.** Double-click any message to react with your default emoji. Double-click again to remove it.
- **Your reactions.** Pin 6 emoji, like the mobile app's reaction bar. The first one is your double-click reaction. Tap a slot, then search for or pick an emoji. Drag slots to reorder, or use **Make default**. It's in the toolbar (the button showing your default emoji) and in the extension popup.
- **Chat themes.** Give each chat its own theme, either a preset or your own two colors. Your sent bubbles get the gradient and the chat background gets a tint. The theme is remembered per chat.
- **Stickers.** Drag a sticker onto the chat, or click it, to send it. Includes an emoji pack, and you can add your own images.
- **Doodles.** Draw something and send it. Includes colors, brush sizes, an eraser, undo/redo, and a transparent or white background.

All of these live in a small toolbar that floats above the message box.

## Install (Chrome, Edge, Brave, Arc)

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick this folder.
3. Reload https://www.instagram.com/direct/ and open a chat.

## Good to know

- **Themes are only visible to you, and are separate from the app's themes.** Instagram's website never receives the theme a chat has in the app (the chat data it loads has no theme fields), so the app's theme can't be copied over. Pick one here instead. It changes nothing for the other person.
- **Stickers and doodles are sent as photos.** Instagram's website has no way to send real stickers, so they go through Instagram's normal photo upload. If you've already typed something in the message box, the image is attached but not sent, so your half-written message isn't sent by surprise. Press Enter to send it.
- **Any emoji works as the default.** If it isn't in your Instagram quick-reaction bar, the extension opens Instagram's full emoji picker and searches for it. That takes a moment longer. A pasted emoji that isn't in the extension's list can only be used if it's in your quick-reaction bar.

## Troubleshooting

Instagram changes its site often, so something may stop working after one of their updates.

- **A theme doesn't color your messages.** Sent bubbles are found by their color: they're the only rounded, strongly colored blocks in a chat. If Instagram changes that, update `isSentBubble` in `src/themes.js`.
- **Double-click does nothing.** Instagram probably renamed its React button. Update `REACT_LABEL` in `src/reactions.js` to match the button's `aria-label`.
- **Stickers or doodles don't attach.** Instagram's photo upload input has probably changed. See `IGX.attachAndSend` in `src/common.js`.

## Files

| File | What it does |
| --- | --- |
| `src/common.js` | Shared settings, DOM helpers, and image sending. |
| `src/reactions.js` | Double-click to react. |
| `src/themes.js` | The per-chat theme picker and chat painting. |
| `src/stickers.js` | The sticker panel, sticker rendering, and drag-and-drop. |
| `src/doodle.js` | The drawing pad. |
| `src/toolbar.js` | The floating toolbar. |
| `src/emoji-data.js` | The emoji list and search words. |
| `src/pinned-editor.js` / `.css` | The "Your reactions" editor, shared by the toolbar and the popup. |
| `src/igx.css` | All styles, with light and dark mode. |
| `popup.html` / `popup.js` | Feature switches and your reactions. |
