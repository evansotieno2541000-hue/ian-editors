
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  const rightPanel = document.querySelector(".right-panel");

  if (!rightPanel) {
    console.warn("IAN Transform: Right panel not found.");
    return;
  }

  if (document.getElementById("ianTransformPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianTransformPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Transform Layer</h3>

    <label style="font-size:12px;color:#aaa;">Edit layer</label>
    <select id="ianTransformTarget"
      style="width:100%;padding:9px;margin:7px 0 15px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="main">Main video</option>
      <option value="selected">Selected timeline layer</option>
    </select>

    <div id="ianTransformControls"></div>

    <button id="ianTransformReset"
      style="width:100%;padding:10px;margin-top:14px;background:#6655dd;color:white;border:0;border-radius:7px;cursor:pointer;">
      Reset Transform
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      Select a video or image layer to transform it. Text layers are not supported by this panel.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianTransformControls");
  const targetSelect = document.getElementById("ianTransformTarget");

  const defaults = {
    x: 0,
    y: 0,
    scale: 100,
    rotation: 0,
    opacity: 100
  };

  let settings = { ...defaults };

  const fields = [
    { key: "x", label: "Horizontal Position", min: -500, max: 500, unit: "px" },
    { key: "y", label: "Vertical Position", min: -500, max: 500, unit: "px" },
    { key: "scale", label: "Size", min: 10, max: 300, unit: "%" },
    { key: "rotation", label: "Rotation", min: -180, max: 180, unit: "°" },
    { key: "opacity", label: "Opacity", min: 0, max: 100, unit: "%" }
  ];

  const sliders = {};

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "14px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#aaa";
    output.textContent = `${defaults[field.key]}${field.unit}`;

    heading.append(label, output);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = field.min;
    slider.max = field.max;
    slider.value = defaults[field.key];
    slider.style.width = "100%";

    slider.addEventListener("input", () => {
      settings[field.key] = Number(slider.value);
      output.textContent = `${slider.value}${field.unit}`;
      apply();
    });

    sliders[field.key] = { slider, output, field };

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function getTarget() {
    if (targetSelect.value === "main") {
      return document.getElementById("videoPreview");
    }

    const clip = (editor.clips || []).find(item =>
      item.id === editor.selectedClip
    );

    if (!clip || clip.type === "text") return null;

    return clip.element || null;
  }

  function apply() {
    const target = getTarget();

    if (!target) return;

    target.style.transform = `
      translate(${settings.x}px, ${settings.y}px)
      scale(${settings.scale / 100})
      rotate(${settings.rotation}deg)
    `;

    target.style.opacity = String(settings.opacity / 100);

    editor.lastTransform = { ...settings };

    window.IANEditorHistory?.record();
  }

  function reset() {
    settings = { ...defaults };

    Object.values(sliders).forEach(item => {
      item.slider.value = defaults[item.field.key];
      item.output.textContent =
        `${defaults[item.field.key]}${item.field.unit}`;
    });

    apply();
  }

  targetSelect.addEventListener("change", () => {
    reset();
  });

  document.getElementById("ianTransformReset")
    .addEventListener("click", reset);

  window.IANEditorTransform = {
    apply,
    reset,
    getSettings: () => ({ ...settings })
  };

  console.log("IAN EDITORS transform controls loaded.");
})();
