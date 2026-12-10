
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  const rightPanel = document.querySelector(".right-panel");

  if (!rightPanel) {
    console.warn("IAN Crop: Right panel not found.");
    return;
  }

  if (document.getElementById("ianCropPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianCropPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Crop & Framing</h3>

    <label style="font-size:12px;color:#aaa;">Crop target</label>
    <select id="ianCropTarget"
      style="width:100%;padding:9px;margin:7px 0 15px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="main">Main video</option>
      <option value="background">Background image</option>
      <option value="selected">Selected image/video layer</option>
    </select>

    <div id="ianCropControls"></div>

    <button id="ianCropApply"
      style="width:100%;padding:10px;margin-top:12px;background:#6655dd;color:white;border:0;border-radius:7px;cursor:pointer;">
      Apply Crop
    </button>

    <button id="ianCropReset"
      style="width:100%;padding:10px;margin-top:8px;background:#34343f;color:white;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Crop
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      Crop hides the edges of the selected preview layer. Export integration is still needed.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianCropControls");
  const targetSelect = document.getElementById("ianCropTarget");

  const defaults = {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  };

  let crop = { ...defaults };

  const fields = [
    { key: "top", label: "Top", min: 0, max: 45 },
    { key: "right", label: "Right", min: 0, max: 45 },
    { key: "bottom", label: "Bottom", min: 0, max: 45 },
    { key: "left", label: "Left", min: 0, max: 45 }
  ];

  const sliders = {};

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "13px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#aaa";
    output.textContent = "0%";

    heading.append(label, output);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = field.min;
    slider.max = field.max;
    slider.value = 0;
    slider.style.width = "100%";

    slider.addEventListener("input", () => {
      crop[field.key] = Number(slider.value);
      output.textContent = `${slider.value}%`;
    });

    sliders[field.key] = { slider, output };

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function getTarget() {
    const type = targetSelect.value;

    if (type === "main") {
      return document.getElementById("videoPreview");
    }

    if (type === "background") {
      return document.getElementById("backgroundPreview");
    }

    const clip = (editor.clips || []).find(
      item => item.id === editor.selectedClip
    );

    if (!clip || !["image", "video"].includes(clip.type)) {
      return null;
    }

    return clip.element || null;
  }

  function apply() {
    const target = getTarget();

    if (!target) {
      alert("Choose a layer with a preview element first.");
      return;
    }

    const { top, right, bottom, left } = crop;

    target.style.clipPath =
      `inset(${top}% ${right}% ${bottom}% ${left}%)`;

    target.style.webkitClipPath =
      `inset(${top}% ${right}% ${bottom}% ${left}%)`;

    editor.lastCrop = {
      target: target.id || "selected-layer",
      ...crop
    };

    window.IANEditorHistory?.record();
  }

  function reset() {
    crop = { ...defaults };

    Object.entries(sliders).forEach(([key, item]) => {
      item.slider.value = 0;
      item.output.textContent = "0%";
    });

    const target = getTarget();

    if (target) {
      target.style.clipPath = "none";
      target.style.webkitClipPath = "none";
    }

    editor.lastCrop = { ...defaults };
  }

  document.getElementById("ianCropApply")
    .addEventListener("click", apply);

  document.getElementById("ianCropReset")
    .addEventListener("click", reset);

  targetSelect.addEventListener("change", () => {
    crop = { ...defaults };

    Object.values(sliders).forEach(item => {
      item.slider.value = 0;
      item.output.textContent = "0%";
    });
  });

  window.IANEditorCrop = {
    apply,
    reset,
    getSettings: () => ({ ...crop })
  };

  console.log("IAN EDITORS crop tool loaded.");
})();
