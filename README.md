# IG Web Plus

A Chrome extension that makes Instagram web DMs nicer to use:

- **Double-click to react.** Double-click any message to react with your default emoji. Double-click again to remove it.
- **Default reaction.** Pick it from the ♥ button on the toolbar or from the extension popup.
- **Chat themes.** Shows the theme a chat has in the Instagram app: your sent bubbles get the theme's gradient and the chat gets its background color.
- **Stickers.** Drag a sticker onto the chat, or click it, to send it. Includes an emoji pack, and you can add your own images.
- **Doodles.** Draw something and send it. Includes colors, brush sizes, an eraser, undo/redo, and a transparent or white background.

All of these live in a small toolbar that floats above the message box.

## Install (Chrome, Edge, Brave, Arc)

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick this folder.
3. Reload https://www.instagram.com/direct/ and open a chat.

## Good to know

- **Themes are only visible to you.** The extension reads the theme Instagram already sends to your browser but doesn't draw. It changes nothing for the other person.
- **Stickers and doodles are sent as photos.** Instagram's website has no way to send real stickers, so they go through Instagram's normal photo upload. If you've already typed something in the message box, the image is attached but not sent, so your half-written message isn't sent by surprise. Press Enter to send it.
- **Reactions must be in your quick reactions.** The double-click reaction has to be one of the quick reactions in your Instagram reaction bar. You can change that bar in the Instagram app.

## Troubleshooting

Instagram changes its site often, so something may stop working after one of their updates.

- **A chat's theme isn't showing.** Turn on **Theme debug** in the extension popup, reload, open the chat, and look in DevTools → Console for `[IG Web Plus] theme found`. Send that output to whoever maintains this extension so the theme can be matched to the chat. In the meantime, the 🎨 menu lists themes seen recently, so you can pin one to the chat, and it has presets too.
- **Double-click does nothing.** Instagram probably renamed its React button. Update `REACT_LABEL` in `src/reactions.js` to match the button's `aria-label`.
- **Stickers or doodles don't attach.** Instagram's photo upload input has probably changed. See `IGX.attachAndSend` in `src/common.js`.

## Files

| File | What it does |
| --- | --- |
| `src/page-hook.js` | Runs inside Instagram's page. Reads chat theme data from Instagram's own network responses without changing them. |
| `src/common.js` | Shared settings, DOM helpers, and image sending. |
| `src/reactions.js` | Double-click to react. |
| `src/themes.js` | Matches themes to chats and paints the chat. |
| `src/stickers.js` | The sticker panel, sticker rendering, and drag-and-drop. |
| `src/doodle.js` | The drawing pad. |
| `src/toolbar.js` | The floating toolbar and the reaction picker. |
| `src/igx.css` | All styles, with light and dark mode. |
| `popup.html` / `popup.js` | Feature switches, default reaction, and theme debug. |
