(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});
  editor.transformState = editor.transformState || {
    main: { x: 0, y: 0, scale: 100, rotation: 0, opacity: 100 }
  };

  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;

  if (!rightPanel) {
    console.warn("IAN Transform: Right panel not found.");
    return;
  }

  if (document.getElementById("ianTransformPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianTransformPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:14px;
    background:#202027;
    border:1px solid #383842;
    border-radius:10px;
    color:#ffffff;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:15px;">Transform Layer</h3>

    <label for="ianTransformTarget" style="font-size:12px;color:#b4b4c2;">Edit layer</label>
    <select id="ianTransformTarget"
      style="width:100%;padding:8px;margin:6px 0 14px;background:#30303a;color:#ffffff;border:1px solid #444;border-radius:7px;">
      <option value="main">Main video</option>
      <option value="selected">Selected timeline layer</option>
    </select>

    <div id="ianTransformControls"></div>

    <button id="ianTransformReset" type="button"
      style="width:100%;padding:9px;margin-top:10px;background:#6655dd;color:#ffffff;border:0;border-radius:7px;cursor:pointer;">
      Reset Transform
    </button>

    <p style="margin:10px 0 0;font-size:11px;color:#9d9daa;line-height:1.45;">
      Select a video or image layer to transform position, scale, rotation, and opacity.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianTransformControls");
  const targetSelect = document.getElementById("ianTransformTarget");
  const resetBtn = document.getElementById("ianTransformReset");

  const defaults = Object.freeze({
    x: 0,
    y: 0,
    scale: 100,
    rotation: 0,
    opacity: 100
  });

  let settings = { ...defaults };

  const fields = [
    { key: "x", label: "Horizontal Position", min: -500, max: 500, unit: "px" },
    { key: "y", label: "Vertical Position", min: -500, max: 500, unit: "px" },
    { key: "scale", label: "Size", min: 10, max: 300, unit: "%" },
    { key: "rotation", label: "Rotation", min: -180, max: 180, unit: "°" },
    { key: "opacity", label: "Opacity", min: 0, max: 100, unit: "%" }
  ];

  const sliders = {};

  function getSelectedClipObject() {
    const sel = editor.selectedClip;
    if (!sel) return null;
    if (typeof sel === "object") return sel;
    return (editor.clips || []).find(item => item.id === sel) || null;
  }

  function resolveTarget() {
    if (targetSelect.value === "main") {
      return {
        element: document.getElementById("videoPreview"),
        clip: null,
        key: "main"
      };
    }

    const clip = getSelectedClipObject();
    if (!clip || clip.type === "text") {
      return { element: null, clip: null, key: null };
    }

    const element =
      clip.element ||
      clip.domElement ||
      (clip.type === "video" ? document.getElementById("videoPreview") : null) ||
      null;

    return { element, clip, key: `clip:${clip.id}` };
  }

  function syncSliders(values) {
    settings = {
      x: Number(values?.x) || 0,
      y: Number(values?.y) || 0,
      scale: Number.isFinite(Number(values?.scale)) ? Number(values.scale) : 100,
      rotation: Number(values?.rotation) || 0,
      opacity: Number.isFinite(Number(values?.opacity)) ? Number(values.opacity) : 100
    };

    fields.forEach(field => {
      const entry = sliders[field.key];
      if (!entry) return;
      const val = settings[field.key];
      entry.slider.value = String(val);
      entry.output.textContent = `${val}${field.unit}`;
    });
  }

  function applyTransformToElement(element, values) {
    if (!element) return;
    element.style.transform =
      `translate(${values.x}px, ${values.y}px) ` +
      `scale(${values.scale / 100}) ` +
      `rotate(${values.rotation}deg)`;
    element.style.opacity = String(Math.max(0, Math.min(1, values.opacity / 100)));
  }

  function persistTransform(targetInfo, values) {
    const copy = { ...values };
    if (targetInfo.clip) {
      targetInfo.clip.transform = copy;
    }
    if (targetInfo.key) {
      editor.transformState[targetInfo.key] = copy;
    }
    editor.lastTransform = copy;
  }

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "12px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#b4b4c2";
    output.textContent = `${defaults[field.key]}${field.unit}`;

    heading.append(label, output);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(field.min);
    slider.max = String(field.max);
    slider.value = String(defaults[field.key]);
    slider.style.width = "100%";
    slider.style.cursor = "pointer";

    slider.addEventListener("input", () => {
      settings[field.key] = Number(slider.value);
      output.textContent = `${slider.value}${field.unit}`;

      const info = resolveTarget();
      applyTransformToElement(info.element, settings);
      persistTransform(info, settings);
    });

    slider.addEventListener("change", () => {
      window.IANEditorHistory?.record?.();
    });

    sliders[field.key] = { slider, output, field };

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function apply(recordHistory = false) {
    const info = resolveTarget();
    if (!info.element && !info.clip) return;

    applyTransformToElement(info.element, settings);
    persistTransform(info, settings);

    if (recordHistory) {
      window.IANEditorHistory?.record?.();
    }
  }

  function loadTargetTransform() {
    const info = resolveTarget();
    const saved =
      info.clip?.transform ||
      (info.key && editor.transformState[info.key]) ||
      defaults;

    syncSliders(saved);
    if (info.element) {
      applyTransformToElement(info.element, settings);
    }
  }

  function reset() {
    const info = resolveTarget();
    syncSliders(defaults);
    applyTransformToElement(info.element, defaults);
    persistTransform(info, defaults);
    window.IANEditorHistory?.record?.();
  }

  targetSelect.addEventListener("change", loadTargetTransform);
  resetBtn.addEventListener("click", reset);

  window.IANEditorTransform = {
    apply: () => apply(true),
    reset,
    loadForTarget: loadTargetTransform,
    getSettings: () => ({ ...settings })
  };

  console.log("IAN EDITORS transform controls loaded.");
})();
