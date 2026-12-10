
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  const rightPanel = document.querySelector(".right-panel");
  const stage = document.getElementById("previewStage");

  if (!rightPanel || !stage) {
    console.warn("IAN Color Correction: Required elements not found.");
    return;
  }

  if (document.getElementById("ianColorPanel")) return;

  const defaults = {
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    fade: 0,
    vignette: 0
  };

  editor.colorCorrection = { ...defaults };

  const panel = document.createElement("section");
  panel.id = "ianColorPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">
      Color Correction
    </h3>

    <div id="ianColorControls"></div>

    <button id="ianColorReset"
      style="width:100%;padding:10px;margin-top:12px;background:#34343f;color:white;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Color
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      These controls create a preview treatment. Advanced highlight and shadow processing will require export integration.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianColorControls");

  const fields = [
    { key: "temperature", label: "Temperature", min: -100, max: 100, unit: "" },
    { key: "tint", label: "Tint", min: -100, max: 100, unit: "" },
    { key: "highlights", label: "Highlights", min: -100, max: 100, unit: "" },
    { key: "shadows", label: "Shadows", min: -100, max: 100, unit: "" },
    { key: "fade", label: "Fade", min: 0, max: 100, unit: "%" },
    { key: "vignette", label: "Vignette", min: 0, max: 100, unit: "%" }
  ];

  const inputs = {};

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "15px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#aaa";

    const input = document.createElement("input");
    input.type = "range";
    input.min = field.min;
    input.max = field.max;
    input.value = 0;
    input.style.width = "100%";

    output.textContent = "0";

    input.addEventListener("input", () => {
      editor.colorCorrection[field.key] = Number(input.value);
      output.textContent = `${input.value}${field.unit}`;
      apply();
    });

    heading.append(label, output);
    wrapper.append(heading, input);
    controls.appendChild(wrapper);

    inputs[field.key] = { input, output, field };
  });

  // A separate overlay allows a simple vignette preview.
  const vignette = document.createElement("div");
  vignette.id = "ianVignetteOverlay";

  vignette.style.cssText = `
    position:absolute;
    inset:0;
    pointer-events:none;
    z-index:90;
    opacity:0;
    background:radial-gradient(ellipse at center, transparent 40%, black 100%);
  `;

  stage.appendChild(vignette);

  function apply() {
    const c = editor.colorCorrection;

    // Approximate temperature and tint using CSS filters.
    const warm = Math.max(0, c.temperature);
    const cool = Math.max(0, -c.temperature);
    const green = Math.max(0, c.tint);
    const magenta = Math.max(0, -c.tint);

    const brightness =
      100 + c.highlights * 0.18 + c.shadows * 0.12;

    const sepia = warm * 0.18;
    const hue = green * 0.08 - magenta * 0.08;

    stage.style.filter = [
      `brightness(${brightness}%)`,
      `sepia(${sepia}%)`,
      `hue-rotate(${hue}deg)`,
      `saturate(${100 + (warm + magenta) * 0.05}%)`
    ].join(" ");

    vignette.style.opacity = String(c.vignette / 100);

    stage.style.setProperty(
      "--ian-fade",
      String(c.fade / 100)
    );

    editor.lastColorCorrection = { ...c };
  }

  function reset() {
    editor.colorCorrection = { ...defaults };

    Object.values(inputs).forEach(item => {
      item.input.value = 0;
      item.output.textContent = "0";
    });

    apply();
  }

  document.getElementById("ianColorReset")
    .addEventListener("click", reset);

  window.IANEditorColor = {
    apply,
    reset,
    getSettings: () => ({ ...editor.colorCorrection })
  };

  apply();

  console.log("IAN EDITORS color correction loaded.");
})();
