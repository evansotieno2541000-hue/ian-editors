
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const stage = document.getElementById("previewStage");
  const overlay = document.getElementById("overlayLayer");
  const rightPanel = document.querySelector(".right-panel");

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
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:16px;">Stickers & Emojis</h3>

    <select id="ianStickerCategory"
      style="width:100%;padding:9px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      ${Object.keys(stickerGroups).map(group =>
        `<option value="${group}">${group}</option>`
      ).join("")}
    </select>

    <div id="ianStickerGrid"
      style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:12px;">
    </div>

    <label style="display:block;margin-top:15px;font-size:12px;color:#aaa;">
      Sticker size
    </label>

    <input id="ianStickerSize" type="range"
      min="20" max="150" value="60" style="width:100%;">

    <button id="ianDeleteSticker"
      style="width:100%;padding:10px;margin-top:12px;background:#873c48;color:white;border:0;border-radius:7px;cursor:pointer;">
      Delete Selected Sticker
    </button>

    <p style="font-size:11px;color:#999;margin-top:12px;">
      Choose a sticker, then drag it around your video preview.
    </p>
  `;

  rightPanel.appendChild(panel);

  const grid = document.getElementById("ianStickerGrid");
  const category = document.getElementById("ianStickerCategory");
  const sizeSlider = document.getElementById("ianStickerSize");

  let selectedSticker = null;

  editor.stickers = editor.stickers || [];

  function renderStickers() {
    grid.innerHTML = "";

    stickerGroups[category.value].forEach(symbol => {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = symbol;

      button.style.cssText = `
        font-size:27px;
        padding:10px 3px;
        background:#30303a;
        border:1px solid #444;
        border-radius:8px;
        cursor:pointer;
      `;

      button.addEventListener("click", () => addSticker(symbol));

      grid.appendChild(button);
    });
  }

  function makeDraggable(element) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originalX = 0;
    let originalY = 0;

    element.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      selectedSticker = element;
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
      const scaleX = stage.offsetWidth / rect.width;
      const scaleY = stage.offsetHeight / rect.height;

      element.style.left =
        `${originalX + (event.clientX - startX) * scaleX}px`;

      element.style.top =
        `${originalY + (event.clientY - startY) * scaleY}px`;
    });

    element.addEventListener("pointerup", () => {
      dragging = false;
    });

    element.addEventListener("pointercancel", () => {
      dragging = false;
    });
  }

  function addSticker(symbol) {
    const sticker = document.createElement("div");

    sticker.textContent = symbol;

    sticker.style.cssText = `
      position:absolute;
      top:40%;
      left:45%;
      font-size:${sizeSlider.value}px;
      cursor:move;
      user-select:none;
      z-index:30;
      pointer-events:auto;
    `;

    overlay.appendChild(sticker);
    makeDraggable(sticker);

    selectedSticker = sticker;

    const clip = {
      id: `sticker-${Date.now()}`,
      type: "sticker",
      name: `Sticker ${symbol}`,
      text: symbol,
      start: 0,
      duration: 5,
      trackName: "videoOverlayTrack",
      element: sticker
    };

    editor.stickers.push(clip);
    editor.clips = editor.clips || [];
    editor.clips.push(clip);

    window.renderTimeline?.();
  }

  category.addEventListener("change", renderStickers);

  sizeSlider.addEventListener("input", () => {
    if (selectedSticker) {
      selectedSticker.style.fontSize = `${sizeSlider.value}px`;
    }
  });

  document.getElementById("ianDeleteSticker").addEventListener("click", () => {
    if (!selectedSticker) {
      alert("Select a sticker first.");
      return;
    }

    selectedSticker.remove();

    editor.stickers = editor.stickers.filter(
      clip => clip.element !== selectedSticker
    );

    editor.clips = (editor.clips || []).filter(
      clip => clip.element !== selectedSticker
    );

    selectedSticker = null;
    window.renderTimeline?.();
  });

  renderStickers();

  window.IANEditorStickers = {
    add: addSticker,
    deleteSelected() {
      document.getElementById("ianDeleteSticker").click();
    }
  };

  console.log("IAN EDITORS stickers loaded.");
})();
