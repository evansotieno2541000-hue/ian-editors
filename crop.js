(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});
  editor.cropState = editor.cropState || {
    main: { top: 0, right: 0, bottom: 0, left: 0 },
    background: { top: 0, right: 0, bottom: 0, left: 0 }
  };

  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;

  if (!rightPanel) {
    console.warn("IAN Crop: Right panel not found.");
    return;
  }

  if (document.getElementById("ianCropPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianCropPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:14px;
    background:#202027;
    border:1px solid #383842;
    border-radius:10px;
    color:#ffffff;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:15px;">Crop & Framing</h3>

    <label for="ianCropTarget" style="font-size:12px;color:#b4b4c2;">Crop target</label>
    <select id="ianCropTarget"
      style="width:100%;padding:8px;margin:6px 0 14px;background:#30303a;color:#ffffff;border:1px solid #444;border-radius:7px;">
      <option value="main">Main video</option>
      <option value="background">Background image</option>
      <option value="selected">Selected clip / layer</option>
    </select>

    <div id="ianCropControls"></div>

    <button id="ianCropApply" type="button"
      style="width:100%;padding:9px;margin-top:10px;background:#6655dd;color:#ffffff;border:0;border-radius:7px;cursor:pointer;">
      Apply Crop
    </button>

    <button id="ianCropReset" type="button"
      style="width:100%;padding:9px;margin-top:8px;background:#34343f;color:#ffffff;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Crop
    </button>

    <p id="ianCropNote" style="margin:10px 0 0;font-size:11px;color:#9d9daa;line-height:1.45;">
      Adjust edges to crop live. Stored crop values are ready for export rendering.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianCropControls");
  const targetSelect = document.getElementById("ianCropTarget");
  const applyBtn = document.getElementById("ianCropApply");
  const resetBtn = document.getElementById("ianCropReset");

  const defaults = Object.freeze({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  });

  let crop = { ...defaults };

  const fields = [
    { key: "top", label: "Top", min: 0, max: 45 },
    { key: "right", label: "Right", min: 0, max: 45 },
    { key: "bottom", label: "Bottom", min: 0, max: 45 },
    { key: "left", label: "Left", min: 0, max: 45 }
  ];

  const sliders = {};

  function getSelectedClipObject() {
    const sel = editor.selectedClip;
    if (!sel) return null;
    if (typeof sel === "object") return sel;
    return (editor.clips || []).find(item => item.id === sel) || null;
  }

  function resolveTarget() {
    const mode = targetSelect.value;

    if (mode === "main") {
      return {
        element: document.getElementById("videoPreview"),
        clip: null,
        key: "main"
      };
    }

    if (mode === "background") {
      return {
        element: document.getElementById("backgroundPreview"),
        clip: null,
        key: "background"
      };
    }

    const clip = getSelectedClipObject();
    if (!clip) {
      return { element: null, clip: null, key: null };
    }

    const element =
      clip.element ||
      clip.domElement ||
      (clip.type === "video" ? document.getElementById("videoPreview") : null) ||
      (clip.type === "background" ? document.getElementById("backgroundPreview") : null) ||
      null;

    return { element, clip, key: `clip:${clip.id}` };
  }

  function syncSlidersToCrop(values) {
    crop = {
      top: Number(values?.top) || 0,
      right: Number(values?.right) || 0,
      bottom: Number(values?.bottom) || 0,
      left: Number(values?.left) || 0
    };

    fields.forEach(field => {
      const entry = sliders[field.key];
      if (!entry) return;
      const val = crop[field.key];
      entry.slider.value = String(val);
      entry.output.textContent = `${val}%`;
    });
  }

  function applyClipPath(element, values) {
    if (!element) return;
    const { top, right, bottom, left } = values;
    const isZero = !top && !right && !bottom && !left;
    const insetValue = isZero ? "none" : `inset(${top}% ${right}% ${bottom}% ${left}%)`;

    element.style.clipPath = insetValue;
    element.style.webkitClipPath = insetValue;
  }

  function persistCrop(targetInfo, values) {
    const copy = { ...values };
    if (targetInfo.clip) {
      targetInfo.clip.crop = copy;
    }
    if (targetInfo.key) {
      editor.cropState[targetInfo.key] = copy;
    }
    editor.lastCrop = {
      target: targetInfo.key || "unknown",
      ...copy
    };
  }

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "11px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#b4b4c2";
    output.textContent = "0%";

    heading.append(label, output);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(field.min);
    slider.max = String(field.max);
    slider.value = "0";
    slider.style.width = "100%";

    slider.addEventListener("input", () => {
      const val = Number(slider.value) || 0;
      crop[field.key] = val;
      output.textContent = `${val}%`;

      const info = resolveTarget();
      applyClipPath(info.element, crop);
      persistCrop(info, crop);
    });

    sliders[field.key] = { slider, output };
    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function apply(recordHistory = true) {
    const info = resolveTarget();

    if (!info.element && !info.clip) {
      alert("Select a valid target or timeline clip first.");
      return;
    }

    applyClipPath(info.element, crop);
    persistCrop(info, crop);

    if (recordHistory) {
      window.IANEditorHistory?.record?.();
    }
  }

  function reset(recordHistory = true) {
    const info = resolveTarget();
    syncSlidersToCrop(defaults);
    applyClipPath(info.element, defaults);
    persistCrop(info, defaults);

    if (recordHistory) {
      window.IANEditorHistory?.record?.();
    }
  }

  function loadTargetCrop() {
    const info = resolveTarget();
    const saved =
      info.clip?.crop ||
      (info.key && editor.cropState[info.key]) ||
      defaults;

    syncSlidersToCrop(saved);
    if (info.element) {
      applyClipPath(info.element, crop);
    }
  }

  applyBtn.addEventListener("click", () => apply(true));
  resetBtn.addEventListener("click", () => reset(true));
  targetSelect.addEventListener("change", loadTargetCrop);

  window.IANEditorCrop = {
    apply: () => apply(true),
    reset: () => reset(true),
    loadForTarget: loadTargetCrop,
    getSettings: () => ({ ...crop })
  };

  console.log("IAN EDITORS crop tool loaded.");
})();
