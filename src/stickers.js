/*
 * Stickers: a panel of stickers you can drag onto the chat (or click) to send.
 *
 * Instagram's website can't send real stickers, so a sticker is sent as a
 * transparent PNG through Instagram's normal photo upload. The built-in pack
 * is emoji rendered as die-cut stickers (white outline + soft shadow); you can
 * add your own images too.
 */
(() => {
  "use strict";
  const { h } = IGX;

  const PACK = ["😂", "🥹", "😍", "😎", "🥳", "😭", "😤", "🤯", "🫠", "🤡", "💀", "👀",
    "🔥", "✨", "💯", "❤️", "💔", "🙏", "👏", "🫶", "🎉", "🌈", "🍕", "🐶", "🐱", "🦄", "🌸", "☕"];
  const SIZE = 384;
  const cache = new Map(); // emoji -> Promise<{blob, url}>
  let custom = [];          // [{ id, dataUrl }]

  // ---------- rendering ----------
  function renderEmojiSticker(emoji) {
    if (cache.has(emoji)) return cache.get(emoji);
    const p = (async () => {
      const pad = 36;
      const glyph = document.createElement("canvas");
      glyph.width = glyph.height = SIZE;
      const g = glyph.getContext("2d");
      g.font = `${SIZE - pad * 2 - 20}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(emoji, SIZE / 2, SIZE / 2 + 12);
      return outline(glyph);
    })();
    cache.set(emoji, p);
    return p;
  }

  /** Die-cut look: white silhouette stamped around the image, plus a soft shadow. */
  async function outline(src) {
    const W = src.width, H = src.height;
    const sil = document.createElement("canvas");
    sil.width = W; sil.height = H;
    const s = sil.getContext("2d");
    s.drawImage(src, 0, 0);
    s.globalCompositeOperation = "source-in";
    s.fillStyle = "#fff";
    s.fillRect(0, 0, W, H);

    const out = document.createElement("canvas");
    out.width = W; out.height = H;
    const o = out.getContext("2d");
    o.shadowColor = "rgba(0,0,0,0.28)";
    o.shadowBlur = 10;
    o.shadowOffsetY = 4;
    const r = Math.round(W * 0.035);
    for (let a = 0; a < 360; a += 15) {
      const rad = (a * Math.PI) / 180;
      o.drawImage(sil, Math.cos(rad) * r, Math.sin(rad) * r);
      if (a === 0) o.shadowColor = "transparent"; // one shadow pass is enough
    }
    o.drawImage(src, 0, 0);
    const blob = await IGX.canvasBlob(out);
    return { blob, url: URL.createObjectURL(blob) };
  }

  async function customSticker(item) {
    if (cache.has(item.id)) return cache.get(item.id);
    const p = (async () => {
      const blob = await (await fetch(item.dataUrl)).blob();
      return { blob, url: item.dataUrl };
    })();
    cache.set(item.id, p);
    return p;
  }

  /** Downscale an uploaded image to fit SIZE and give it the die-cut outline. */
  async function importImage(file) {
    const bmp = await createImageBitmap(file);
    const pad = 36;
    const scale = Math.min((SIZE - pad * 2) / bmp.width, (SIZE - pad * 2) / bmp.height, 1);
    const w = Math.round(bmp.width * scale), hgt = Math.round(bmp.height * scale);
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    c.getContext("2d").drawImage(bmp, (SIZE - w) / 2, (SIZE - hgt) / 2, w, hgt);
    const { blob } = await outline(c);
    return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  }

  // ---------- sending ----------
  async function send(getSticker) {
    const { blob } = await getSticker();
    IGX.closePanel?.();
    await IGX.attachAndSend(blob, "sticker.png");
  }

  // ---------- drag onto the chat ----------
  let dragging = null; // () => Promise<{blob}>
  let zone = null;

  function showZone() {
    const main = document.querySelector('[role="main"]') || document.body;
    const r = main.getBoundingClientRect();
    zone = h("div", {
      class: "igx-dropzone",
      style: { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` },
      ondragover: (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; zone.classList.add("igx-over"); },
      ondragleave: () => zone.classList.remove("igx-over"),
      ondrop: (e) => {
        e.preventDefault();
        const get = dragging;
        hideZone();
        if (get) send(get);
      },
    }, h("div", { class: "igx-dropzone-label" }, "Drop to send sticker"));
    IGX.root().prepend(zone); // below the panel so the panel stays usable
  }
  function hideZone() { zone?.remove(); zone = null; dragging = null; }

  function stickerButton(label, getSticker, onRemove) {
    const img = h("img", { alt: "", draggable: "false" });
    getSticker().then(({ url }) => (img.src = url));
    const btn = h("button", {
      class: "igx-sticker", title: `${label} — click or drag onto the chat`, "aria-label": `Send ${label} sticker`,
      draggable: "true",
      onclick: () => send(getSticker),
      ondragstart: (e) => {
        dragging = getSticker;
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("application/x-igx-sticker", label);
        if (img.complete && img.naturalWidth) e.dataTransfer.setDragImage(img, 40, 40);
        requestAnimationFrame(showZone);
      },
      ondragend: hideZone,
    }, img);
    if (!onRemove) return btn;
    return h("div", { class: "igx-sticker-wrap" }, btn,
      h("button", { class: "igx-sticker-x", title: "Remove sticker", "aria-label": `Remove ${label}`, onclick: onRemove }, "×"));
  }

  function panel() {
    const fileInput = h("input", {
      type: "file", accept: "image/*", multiple: true, hidden: true,
      onchange: async (e) => {
        for (const f of e.target.files) {
          try { custom.push({ id: `c${Date.now()}${Math.random().toString(36).slice(2, 6)}`, dataUrl: await importImage(f) }); }
          catch (err) { console.warn(IGX.LOG, err); IGX.toast("Couldn't read that image"); }
        }
        IGX.local.set("igxStickers", custom);
        rerender();
      },
    });
    const rerender = () => document.querySelector(".igx-panel")?.replaceChildren(panel());

    return h("div", { class: "igx-sticker-panel" },
      h("div", { class: "igx-panel-title" }, "Stickers"),
      h("p", { class: "igx-hint igx-hint-top" }, "Drag onto the chat, or click to send."),
      h("div", { class: "igx-subtitle" }, "Yours"),
      h("div", { class: "igx-sticker-grid" },
        custom.map((c, i) => stickerButton(`Your sticker ${i + 1}`, () => customSticker(c), () => {
          custom = custom.filter((x) => x !== c);
          IGX.local.set("igxStickers", custom);
          rerender();
        })),
        h("button", { class: "igx-sticker igx-sticker-add", title: "Add your own sticker", "aria-label": "Add your own sticker", onclick: () => fileInput.click() }, "+"),
        fileInput),
      h("div", { class: "igx-subtitle" }, "Emoji"),
      h("div", { class: "igx-sticker-grid" }, PACK.map((e) => stickerButton(e, () => renderEmojiSticker(e)))));
  }

  (IGX.tools = IGX.tools || []).push({
    id: "stickers",
    label: "Stickers",
    feature: "stickers",
    icon: () => h("span", { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.5V7a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h5.5"/><path d="M21 12.5 12.5 21c0-4.7 3.8-8.5 8.5-8.5z"/><path d="M8.5 13.5c.8 1 2 1.6 3.5 1.6"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/></svg>' }),
    panel,
  });

  IGX.ready.then(async () => { custom = await IGX.local.get("igxStickers", []); });
})();
