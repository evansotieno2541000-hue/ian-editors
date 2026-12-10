
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const stage = document.getElementById("previewStage");
  const captionLayer = document.getElementById("captionLayer");
  const rightPanel = document.querySelector(".right-panel");

  if (!stage || !captionLayer || !rightPanel) {
    console.warn("IAN Text Editor: Required elements not found.");
    return;
  }

  if (document.getElementById("ianTextPanel")) return;

  editor.textElements = editor.textElements || [];

  const panel = document.createElement("section");
  panel.id = "ianTextPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Text Editor</h3>

    <textarea id="ianTextInput" placeholder="Enter your text..."
      style="width:100%;min-height:65px;box-sizing:border-box;padding:10px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;resize:vertical;"></textarea>

    <label style="display:block;margin-top:12px;font-size:12px;color:#aaa;">Font</label>
    <select id="ianTextFont"
      style="width:100%;padding:9px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="Arial">Arial</option>
      <option value="Georgia">Georgia</option>
      <option value="Verdana">Verdana</option>
      <option value="Impact">Impact</option>
      <option value="Courier New">Courier New</option>
      <option value="Trebuchet MS">Trebuchet MS</option>
    </select>

    <div style="display:flex;gap:10px;margin-top:12px;">
      <div style="flex:1;">
        <label style="font-size:12px;color:#aaa;">Text color</label>
        <input id="ianTextColor" type="color" value="#ffffff" style="width:100%;height:36px;">
      </div>
      <div style="flex:1;">
        <label style="font-size:12px;color:#aaa;">Outline color</label>
        <input id="ianTextOutline" type="color" value="#000000" style="width:100%;height:36px;">
      </div>
    </div>

    <label style="display:block;margin-top:12px;font-size:12px;color:#aaa;">
      Font size
    </label>
    <input id="ianTextSize" type="range" min="12" max="100" value="36" style="width:100%;">

    <div style="display:flex;gap:8px;margin-top:12px;">
      <button id="ianTextBold" type="button">Bold</button>
      <button id="ianTextItalic" type="button">Italic</button>
      <button id="ianTextShadow" type="button">Shadow</button>
    </div>

    <label style="display:block;margin-top:12px;font-size:12px;color:#aaa;">
      Alignment
    </label>
    <select id="ianTextAlign"
      style="width:100%;padding:9px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="center">Center</option>
      <option value="left">Left</option>
      <option value="right">Right</option>
    </select>

    <button id="ianAddText" type="button"
      style="width:100%;padding:11px;margin-top:15px;background:#6655dd;color:white;border:0;border-radius:7px;cursor:pointer;">
      Add Text to Video
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      Select a text item in the preview to edit it.
    </p>
  `;

  rightPanel.appendChild(panel);

  const get = id => document.getElementById(id);

  let selectedText = null;
  let bold = false;
  let italic = false;
  let shadow = true;

  const buttons = ["ianTextBold", "ianTextItalic", "ianTextShadow"];

  buttons.forEach(id => {
    get(id).style.cssText =
      "flex:1;padding:9px;background:#34343f;color:white;border:1px solid #555;border-radius:6px;cursor:pointer;";
  });

  get("ianTextBold").addEventListener("click", () => {
    bold = !bold;
    updateSelected();
  });

  get("ianTextItalic").addEventListener("click", () => {
    italic = !italic;
    updateSelected();
  });

  get("ianTextShadow").addEventListener("click", () => {
    shadow = !shadow;
    updateSelected();
  });

  function updateSelected() {
    if (!selectedText) return;

    selectedText.style.fontWeight = bold ? "bold" : "normal";
    selectedText.style.fontStyle = italic ? "italic" : "normal";
    selectedText.style.textShadow = shadow
      ? `2px 2px 5px #000`
      : "none";

    selectedText.style.fontFamily = get("ianTextFont").value;
    selectedText.style.color = get("ianTextColor").value;
    selectedText.style.fontSize = `${get("ianTextSize").value}px`;
    selectedText.style.textAlign = get("ianTextAlign").value;
    selectedText.style.webkitTextStroke =
      `1px ${get("ianTextOutline").value}`;

    selectedText.textContent = get("ianTextInput").value;
  }

  [
    "ianTextFont",
    "ianTextColor",
    "ianTextOutline",
    "ianTextSize",
    "ianTextAlign",
    "ianTextInput"
  ].forEach(id => {
    get(id).addEventListener("input", updateSelected);
    get(id).addEventListener("change", updateSelected);
  });

  function makeDraggable(element) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originalX = 0;
    let originalY = 0;

    element.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      dragging = true;
      element.setPointerCapture(event.pointerId);

      startX = event.clientX;
      startY = event.clientY;
      originalX = element.offsetLeft;
      originalY = element.offsetTop;

      selectedText = element;
      get("ianTextInput").value = element.textContent;
    });

    element.addEventListener("pointermove", event => {
      if (!dragging) return;

      const rect = stage.getBoundingClientRect();
      const scaleX = stage.offsetWidth / rect.width;
      const scaleY = stage.offsetHeight / rect.height;

      const dx = (event.clientX - startX) * scaleX;
      const dy = (event.clientY - startY) * scaleY;

      element.style.left = `${originalX + dx}px`;
      element.style.top = `${originalY + dy}px`;
    });

    element.addEventListener("pointerup", () => {
      dragging = false;
    });

    element.addEventListener("pointercancel", () => {
      dragging = false;
    });
  }

  get("ianAddText").addEventListener("click", () => {
    const content = get("ianTextInput").value.trim();

    if (!content) {
      alert("Please enter some text first.");
      return;
    }

    const text = document.createElement("div");

    text.textContent = content;
    text.style.cssText = `
      position:absolute;
      top:40%;
      left:50%;
      transform:translate(-50%,-50%);
      color:white;
      font-family:Arial;
      font-size:36px;
      font-weight:normal;
      text-align:center;
      white-space:pre-wrap;
      cursor:move;
      z-index:20;
      pointer-events:auto;
      -webkit-text-stroke:1px black;
      text-shadow:2px 2px 5px black;
    `;

    captionLayer.appendChild(text);
    selectedText = text;

    makeDraggable(text);
    updateSelected();

    const clip = {
      id: `text-${Date.now()}`,
      type: "text",
      name: content.slice(0, 30),
      text: content,
      start: 0,
      duration: 5,
      trackName: "textTrack",
      element: text
    };

    editor.clips = editor.clips || [];
    editor.clips.push(clip);
    editor.textElements.push(clip);

    window.renderTimeline?.();
  });

  window.IANEditorText = {
    select(element) {
      if (!element) return;
      selectedText = element;
      get("ianTextInput").value = element.textContent;
    },

    update: updateSelected
  };

  console.log("IAN EDITORS text editor loaded.");
})();
