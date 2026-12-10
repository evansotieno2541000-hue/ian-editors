
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const defaults = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    grayscale: 0,
    sepia: 0,
    hue: 0
  };

  editor.effects = { ...defaults };

  const presets = {
    Original: { ...defaults },
    Cinematic: {
      ...defaults,
      brightness: 92,
      contrast: 118,
      saturation: 110
    },
    Vintage: {
      ...defaults,
      brightness: 105,
      contrast: 90,
      saturation: 75,
      sepia: 30,
      hue: 350
    },
    "Black & White": {
      ...defaults,
      saturation: 0,
      grayscale: 100
    },
    Warm: {
      ...defaults,
      brightness: 105,
      saturation: 115,
      sepia: 18
    },
    Cool: {
      ...defaults,
      contrast: 110,
      saturation: 105,
      hue: 195
    }
  };

  const stage = document.getElementById("previewStage");
  const rightPanel = document.querySelector(".right-panel");

  if (!stage || !rightPanel) {
    console.warn("IAN Effects: Preview stage or right panel not found.");
    return;
  }

  // Avoid creating the panel twice.
  if (document.getElementById("ianEffectsPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianEffectsPanel";

  panel.style.cssText = `
    margin-top: 18px;
    padding: 16px;
    background: #202027;
    border: 1px solid #383842;
    border-radius: 12px;
    color: white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">
      Video Effects
    </h3>

    <label style="display:block;margin-bottom:7px;font-size:12px;color:#aaa;">
      Filter Preset
    </label>

    <select id="ianEffectPreset"
      style="width:100%;padding:10px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;margin-bottom:18px;">
      <option>Original</option>
      <option>Cinematic</option>
      <option>Vintage</option>
      <option>Black & White</option>
      <option>Warm</option>
      <option>Cool</option>
    </select>

    <div id="ianEffectControls"></div>

    <button id="ianResetEffects"
      style="width:100%;padding:10px;margin-top:15px;background:#34343f;color:white;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Effects
    </button>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianEffectControls");

  const settings = [
    { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
    { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%" },
    { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%" },
    { key: "blur", label: "Blur", min: 0, max: 20, unit: "px" },
    { key: "grayscale", label: "Grayscale", min: 0, max: 100, unit: "%" },
    { key: "sepia", label: "Sepia", min: 0, max: 100, unit: "%" },
    { key: "hue", label: "Hue Rotation", min: 0, max: 360, unit: "°" }
  ];

  settings.forEach(setting => {
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "margin-bottom:15px;";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;";

    const label = document.createElement("label");
    label.textContent = setting.label;

    const value = document.createElement("span");
    value.id = `ianValue_${setting.key}`;
    value.style.color = "#aaa";

    heading.append(label, value);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = setting.min;
    slider.max = setting.max;
    slider.step = 1;
    slider.value = defaults[setting.key];
    slider.style.width = "100%";
    slider.style.cursor = "pointer";

    slider.addEventListener("input", () => {
      editor.effects[setting.key] = Number(slider.value);
      value.textContent = `${slider.value}${setting.unit}`;
      applyEffects();
      document.getElementById("ianEffectPreset").value = "Original";
    });

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);

    value.textContent = `${slider.value}${setting.unit}`;
  });

  function applyEffects() {
    const e = editor.effects;

    stage.style.filter = [
      `brightness(${e.brightness}%)`,
      `contrast(${e.contrast}%)`,
      `saturate(${e.saturation}%)`,
      `blur(${e.blur}px)`,
      `grayscale(${e.grayscale}%)`,
      `sepia(${e.sepia}%)`,
      `hue-rotate(${e.hue}deg)`
    ].join(" ");
  }

  function setEffects(values) {
    editor.effects = { ...defaults, ...values };

    settings.forEach(setting => {
      const slider = controls.querySelector(
        `input[type="range"]:nth-of-type(${settings.indexOf(setting) + 1})`
      );

      if (slider) {
        slider.value = editor.effects[setting.key];
      }

      const value = document.getElementById(`ianValue_${setting.key}`);
      if (value) {
        value.textContent =
          `${editor.effects[setting.key]}${setting.unit}`;
      }
    });

    applyEffects();
  }

  document.getElementById("ianEffectPreset").addEventListener("change", event => {
    const preset = presets[event.target.value];
    if (preset) setEffects(preset);
  });

  document.getElementById("ianResetEffects").addEventListener("click", () => {
    document.getElementById("ianEffectPreset").value = "Original";
    setEffects(defaults);
  });

  window.IANEditorEffects = {
    set: setEffects,
    reset: () => setEffects(defaults),
    presets
  };

  applyEffects();

  console.log("IAN EDITORS effects loaded.");
})();
