(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});
  editor.stickers = Array.isArray(editor.stickers) ? editor.stickers : [];

  const stage = document.getElementById("previewStage");
  const overlay = document.getElementById("overlayLayer");
  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;

  if (!stage || !overlay || !rightPanel) {
    console.warn("IAN Stickers: Required elements not found.");
    return;
  }

  if (document.getElementById("ianStickersPanel")) return;

  const stickerGroups = {
    "Popular": ["⭐", "❤️", "🔥", "✨", "💯", "👏", "🎉", "💥"],
    "Faces": ["😀", "😂", "😍", "😎", "🥳", "😭", "🤔", "😱"],
    "Symbols": ["✓", "✦", "➜", "♥", "★", "⚡", "☀", "☁"],
    "Shapes": ["●", "■", "▲", "◆", "★", "⬟", "✚", "✖"],
    "Video": ["▶", "⏸", "⏺", "🎬", "🎥", "📸", "🎵", "🎧"]
  };

  const panel = document.createElement("section");
  panel.id = "ianStickersPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:14px;
    background:#202027;
    border:1px solid #383842;
    border-radius:10px;
    color:#ffffff;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 10px;font-size:15px;">Stickers & Emojis</h3>

    <select id="ianStickerCategory"
      style="width:100%;padding:8px;background:#30303a;color:#ffffff;border:1px solid #444;border-radius:7px;">
      ${Object.keys(stickerGroups).map(group =>
        `<option value="${group}">${group}</option>`
      ).join("")}
    </select>

    <div id="ianStickerGrid"
      style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:12px;">
    </div>

    <label for="ianStickerSize" style="display:block;margin-top:14px;font-size:12px;color:#b4b4c2;">
      Sticker size
    </label>

    <input id="ianStickerSize" type="range"
      min="20" max="150" value="60" style="width:100%;cursor:pointer;">

    <button id="ianDeleteSticker" type="button"
      style="width:100%;padding:9px;margin-top:12px;background:#873c48;color:#ffffff;border:0;border-radius:7px;cursor:pointer;">
      Delete Selected Sticker
    </button>

    <p style="font-size:11px;color:#9d9daa;margin-top:10px;line-height:1.45;">
      Choose a sticker, then drag it around your video preview.
    </p>
  `;

  rightPanel.appendChild(panel);

  const grid = document.getElementById("ianStickerGrid");
  const category = document.getElementById("ianStickerCategory");
  const sizeSlider = document.getElementById("ianStickerSize");
  const deleteBtn = document.getElementById("ianDeleteSticker");

  let selectedSticker = null;
  let selectedClip = null;

  function selectStickerElement(element, clip = null) {
    if (selectedSticker && selectedSticker !== element) {
      selectedSticker.style.outline = "none";
    }

    selectedSticker = element;
    selectedClip = clip || editor.stickers.find(s => s.element === element) || null;

    if (selectedSticker) {
      selectedSticker.style.outline = "2px dashed #987fff";
      const currentSize = parseInt(getComputedStyle(selectedSticker).fontSize, 10) || 60;
      sizeSlider.value = String(Math.max(20, Math.min(150, currentSize)));
    }
  }

  function renderStickers() {
    grid.innerHTML = "";

    (stickerGroups[category.value] || []).forEach(symbol => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = symbol;

      button.style.cssText = `
        font-size:24px;
        padding:8px 3px;
        background:#30303a;
        color:#ffffff;
        border:1px solid #444;
        border-radius:8px;
        cursor:pointer;
      `;

      button.addEventListener("click", () => addSticker(symbol));
      grid.appendChild(button);
    });
  }

  function makeDraggable(element, clip) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originalX = 0;
    let originalY = 0;

    element.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      selectStickerElement(element, clip);
      dragging = true;
      element.setPointerCapture(event.pointerId);

      startX = event.clientX;
      startY = event.clientY;
      originalX = element.offsetLeft;
      originalY = element.offsetTop;
    });

    element.addEventListener("pointermove", event => {
      if (!dragging) return;

      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const scaleX = stage.clientWidth / rect.width;
      const scaleY = stage.clientHeight / rect.height;

      const nextLeft = originalX + (event.clientX - startX) * scaleX;
      const nextTop = originalY + (event.clientY - startY) * scaleY;

      const maxLeft = Math.max(0, stage.clientWidth - element.offsetWidth);
      const maxTop = Math.max(0, stage.clientHeight - element.offsetHeight);

      const clampedLeft = Math.max(0, Math.min(maxLeft, nextLeft));
      const clampedTop = Math.max(0, Math.min(maxTop, nextTop));

      element.style.left = `${clampedLeft}px`;
      element.style.top = `${clampedTop}px`;

      if (clip) {
        clip.x = clampedLeft;
        clip.y = clampedTop;
      }
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      window.IANEditorHistory?.record?.();
    };

    element.addEventListener("pointerup", endDrag);
    element.addEventListener("pointercancel", endDrag);
  }

  function addSticker(symbol) {
    const size = Number(sizeSlider.value) || 60;
    const sticker = document.createElement("div");

    sticker.textContent = symbol;
    sticker.style.cssText = `
      position:absolute;
      top:38%;
      left:44%;
      font-size:${size}px;
      line-height:1;
      cursor:move;
      user-select:none;
      z-index:30;
      pointer-events:auto;
    `;

    overlay.appendChild(sticker);

    const startTime =
      window.IANEditorPlayback?.getTime?.() ??
      window.IANEditorTimeline?.getCurrentTime?.() ??
      0;

    const clip = {
      id: `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "image",
      subtype: "sticker",
      name: `Sticker ${symbol}`,
      text: symbol,
      fontSize: size,
      start: Math.max(0, startTime),
      duration: 5,
      trackName: "imageTrack",
      element: sticker,
      domElement: sticker
    };

    makeDraggable(sticker, clip);
    selectStickerElement(sticker, clip);

    editor.stickers.push(clip);
    editor.clips = Array.isArray(editor.clips) ? editor.clips : [];
    editor.clips.push(clip);

    window.renderTimeline?.();
    window.IANEditorHistory?.record?.();
  }

  category.addEventListener("change", renderStickers);

  sizeSlider.addEventListener("input", () => {
    const newSize = Number(sizeSlider.value) || 60;
    if (selectedSticker) {
      selectedSticker.style.fontSize = `${newSize}px`;
    }
    if (selectedClip) {
      selectedClip.fontSize = newSize;
    }
  });

  sizeSlider.addEventListener("change", () => {
    if (selectedSticker) {
      window.IANEditorHistory?.record?.();
    }
  });

  function deleteSelectedSticker() {
    if (!selectedSticker) {
      alert("Select a sticker first.");
      return;
    }

    const targetEl = selectedSticker;
    targetEl.remove();

    editor.stickers = (editor.stickers || []).filter(
      clip => clip.element !== targetEl && clip.domElement !== targetEl
    );

    editor.clips = (editor.clips || []).filter(
      clip => clip.element !== targetEl && clip.domElement !== targetEl
    );

    selectedSticker = null;
    selectedClip = null;

    window.renderTimeline?.();
    window.IANEditorHistory?.record?.();
  }

  deleteBtn.addEventListener("click", deleteSelectedSticker);

  renderStickers();

  window.IANEditorStickers = {
    add: addSticker,
    deleteSelected: deleteSelectedSticker
  };

  console.log("IAN EDITORS stickers loaded.");
})();
