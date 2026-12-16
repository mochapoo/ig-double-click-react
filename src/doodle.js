/*
 * Doodles: draw something and send it to the chat as an image.
 * Smooth strokes, colours, three brush sizes, eraser, undo/redo, clear, and
 * a transparent or white background.
 */
(() => {
  "use strict";
  const { h } = IGX;

  const COLORS = ["#111111", "#ffffff", "#ff3b5c", "#ff9f1a", "#ffd60a", "#34c759", "#0a84ff", "#a259ff"];
  const SIZES = [{ label: "Thin", px: 3 }, { label: "Medium", px: 8 }, { label: "Thick", px: 18 }];
  const CSS_SIZE = 440;

  function open() {
    IGX.closePanel?.();
    if (document.querySelector(".igx-doodle")) return;

    const state = { color: COLORS[2], size: SIZES[1].px, eraser: false, bg: "transparent", strokes: [], redo: [] };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = h("canvas", { class: "igx-canvas", width: CSS_SIZE * dpr, height: CSS_SIZE * dpr, "aria-label": "Drawing area" });
    const ctx = canvas.getContext("2d");

    function drawStroke(c, s, scale) {
      const pts = s.points;
      c.save();
      c.globalCompositeOperation = s.eraser ? "destination-out" : "source-over";
      c.strokeStyle = s.color;
      c.fillStyle = s.color;
      c.lineWidth = s.size * scale;
      c.lineCap = c.lineJoin = "round";
      if (pts.length === 1) {
        c.beginPath();
        c.arc(pts[0].x * scale, pts[0].y * scale, (s.size * scale) / 2, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.moveTo(pts[0].x * scale, pts[0].y * scale);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
          c.quadraticCurveTo(pts[i].x * scale, pts[i].y * scale, mx * scale, my * scale);
        }
        const last = pts[pts.length - 1];
        c.lineTo(last.x * scale, last.y * scale);
        c.stroke();
      }
      c.restore();
    }

    function redraw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of state.strokes) drawStroke(ctx, s, dpr);
      undoBtn.disabled = !state.strokes.length;
      redoBtn.disabled = !state.redo.length;
      sendBtn.disabled = !state.strokes.length;
    }

    // ---------- drawing ----------
    let current = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * CSS_SIZE, y: ((e.clientY - r.top) / r.height) * CSS_SIZE };
    };
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      current = { color: state.color, size: state.size, eraser: state.eraser, points: [pos(e)] };
      state.strokes.push(current);
      state.redo = [];
      redraw();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!current) return;
      for (const ev of e.getCoalescedEvents?.() || [e]) current.points.push(pos(ev));
      redraw();
    });
    const end = () => { current = null; };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);

    // ---------- controls ----------
    const undo = () => { if (state.strokes.length) { state.redo.push(state.strokes.pop()); redraw(); } };
    const redo = () => { if (state.redo.length) { state.strokes.push(state.redo.pop()); redraw(); } };

    const swatches = COLORS.map((c) => h("button", {
      class: "igx-color", style: { background: c }, title: c, "aria-label": `Colour ${c}`,
      "aria-pressed": String(c === state.color),
      onclick: () => { state.color = c; state.eraser = false; sync(); },
    }));
    const picker = h("input", {
      type: "color", class: "igx-color-input", value: "#ff3b5c", title: "Custom colour", "aria-label": "Custom colour",
      oninput: (e) => { state.color = e.target.value; state.eraser = false; sync(); },
    });
    const sizeBtns = SIZES.map((s) => h("button", {
      class: "igx-size", title: s.label, "aria-label": `${s.label} brush`, "aria-pressed": String(s.px === state.size),
      onclick: () => { state.size = s.px; sync(); },
    }, h("span", { style: { width: `${Math.max(4, s.px)}px`, height: `${Math.max(4, s.px)}px` } })));
    const eraserBtn = h("button", { class: "igx-chip", "aria-pressed": "false", onclick: () => { state.eraser = !state.eraser; sync(); } }, "Eraser");
    const bgBtn = h("button", { class: "igx-chip", "aria-pressed": "false", title: "White background instead of transparent",
      onclick: () => { state.bg = state.bg === "white" ? "transparent" : "white"; sync(); } }, "White bg");
    const undoBtn = h("button", { class: "igx-chip", onclick: undo, title: "Undo (⌘Z)" }, "Undo");
    const redoBtn = h("button", { class: "igx-chip", onclick: redo, title: "Redo (⇧⌘Z)" }, "Redo");
    const clearBtn = h("button", { class: "igx-chip", onclick: () => { state.redo = [...state.strokes].reverse(); state.strokes = []; redraw(); } }, "Clear");
    const sendBtn = h("button", { class: "igx-primary", onclick: send }, "Send");
    const cancelBtn = h("button", { class: "igx-secondary", onclick: close }, "Cancel");

    function sync() {
      swatches.forEach((b) => b.setAttribute("aria-pressed", String(!state.eraser && b.title === state.color)));
      sizeBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(SIZES[i].px === state.size)));
      eraserBtn.setAttribute("aria-pressed", String(state.eraser));
      bgBtn.setAttribute("aria-pressed", String(state.bg === "white"));
      board.classList.toggle("igx-board-white", state.bg === "white");
      canvas.style.cursor = state.eraser ? "cell" : "crosshair";
    }

    async function send() {
      // Crop to the drawing (plus margin) so small doodles aren't lost in empty space.
      const out = document.createElement("canvas");
      const S = 2; // export scale
      out.width = out.height = CSS_SIZE * S;
      const o = out.getContext("2d");
      if (state.bg === "white") { o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height); }
      // erasing must only cut strokes, not the white background, so draw strokes on their own layer
      const layer = document.createElement("canvas");
      layer.width = layer.height = out.width;
      const l = layer.getContext("2d");
      for (const s of state.strokes) drawStroke(l, s, S);
      o.drawImage(layer, 0, 0);
      const cropped = crop(out, layer, 24 * S);
      const blob = await IGX.canvasBlob(cropped);
      close();
      await IGX.attachAndSend(blob, "doodle.png");
    }

    function crop(full, inkLayer, margin) {
      const { width: W, height: H } = inkLayer;
      const data = inkLayer.getContext("2d").getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
        if (data[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return full;
      x0 = Math.max(0, x0 - margin); y0 = Math.max(0, y0 - margin);
      x1 = Math.min(W, x1 + margin); y1 = Math.min(H, y1 + margin);
      const c = document.createElement("canvas");
      c.width = x1 - x0; c.height = y1 - y0;
      c.getContext("2d").drawImage(full, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
      return c;
    }

    function onKey(e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    }

    function close() {
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
    }

    const board = h("div", { class: "igx-board" }, canvas);
    const overlay = h("div", { class: "igx-modal-backdrop igx-doodle", // Clicking outside only closes an empty canvas, so a stray click can't lose a drawing.
      onpointerdown: (e) => { if (e.target === overlay && !state.strokes.length) close(); } },
      h("div", { class: "igx-modal", role: "dialog", "aria-modal": "true", "aria-label": "Doodle" },
        h("div", { class: "igx-modal-head" }, h("div", { class: "igx-panel-title" }, "Doodle"), h("div", { class: "igx-row" }, undoBtn, redoBtn, clearBtn)),
        board,
        h("div", { class: "igx-row igx-wrap" }, swatches, picker),
        h("div", { class: "igx-row igx-wrap" }, sizeBtns, eraserBtn, bgBtn),
        h("div", { class: "igx-row igx-end" }, cancelBtn, sendBtn)));

    IGX.root().appendChild(overlay);
    document.addEventListener("keydown", onKey, true);
    sync();
    redraw();
    canvas.focus();
  }

  (IGX.tools = IGX.tools || []).push({
    id: "doodle",
    label: "Doodle",
    feature: "doodles",
    icon: () => h("span", { html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>' }),
    onClick: open,
  });

  IGX.openDoodle = open;
})();
