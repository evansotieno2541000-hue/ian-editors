(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});

  const defaults = Object.freeze({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    grayscale: 0,
    sepia: 0,
    hue: 0
  });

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

  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;

  if (!rightPanel) {
    console.warn("IAN Effects: Right panel not found.");
    return;
  }

  if (document.getElementById("ianEffectsPanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianEffectsPanel";

  panel.style.cssText = `
    margin-top: 18px;
    padding: 14px;
    background: #202027;
    border: 1px solid #383842;
    border-radius: 10px;
    color: #ffffff;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:15px;">
      Video Effects
    </h3>

    <label for="ianEffectPreset" style="display:block;margin-bottom:6px;font-size:12px;color:#b4b4c2;">
      Filter Preset
    </label>

    <select id="ianEffectPreset"
      style="width:100%;padding:8px;background:#30303a;color:#ffffff;border:1px solid #444;border-radius:7px;margin-bottom:14px;">
      <option value="Original">Original</option>
      <option value="Cinematic">Cinematic</option>
      <option value="Vintage">Vintage</option>
      <option value="Black & White">Black & White</option>
      <option value="Warm">Warm</option>
      <option value="Cool">Cool</option>
    </select>

    <div id="ianEffectControls"></div>

    <button id="ianResetEffects" type="button"
      style="width:100%;padding:9px;margin-top:10px;background:#34343f;color:#ffffff;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Effects
    </button>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianEffectControls");
  const presetSelect = document.getElementById("ianEffectPreset");
  const resetBtn = document.getElementById("ianResetEffects");

  const settings = [
    { key: "brightness", label: "Brightness", min: 0, max: 200, unit: "%" },
    { key: "contrast", label: "Contrast", min: 0, max: 200, unit: "%" },
    { key: "saturation", label: "Saturation", min: 0, max: 200, unit: "%" },
    { key: "blur", label: "Blur", min: 0, max: 20, unit: "px" },
    { key: "grayscale", label: "Grayscale", min: 0, max: 100, unit: "%" },
    { key: "sepia", label: "Sepia", min: 0, max: 100, unit: "%" },
    { key: "hue", label: "Hue Rotation", min: 0, max: 360, unit: "°" }
  ];

  const sliderMap = new Map();

  function buildFilterString(eff) {
    const e = { ...defaults, ...eff };
    return [
      `brightness(${Number(e.brightness) || 100}%)`,
      `contrast(${Number(e.contrast) || 100}%)`,
      `saturate(${Number(e.saturation) || 100}%)`,
      `blur(${Number(e.blur) || 0}px)`,
      `grayscale(${Number(e.grayscale) || 0}%)`,
      `sepia(${Number(e.sepia) || 0}%)`,
      `hue-rotate(${Number(e.hue) || 0}deg)`
    ].join(" ");
  }

  function applyEffects() {
    const filterStr = buildFilterString(editor.effects);
    editor.cssFilter = filterStr;

    const videoEl = document.getElementById("videoPreview");
    const bgEl = document.getElementById("backgroundPreview");

    if (videoEl) {
      videoEl.style.filter = filterStr;
    }
    if (bgEl) {
      bgEl.style.filter = filterStr;
    }
  }

  settings.forEach(setting => {
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "margin-bottom:12px;";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;";

    const label = document.createElement("label");
    label.textContent = setting.label;

    const value = document.createElement("span");
    value.id = `ianValue_${setting.key}`;
    value.style.color = "#b4b4c2";
    value.textContent = `${defaults[setting.key]}${setting.unit}`;

    heading.append(label, value);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(setting.min);
    slider.max = String(setting.max);
    slider.step = "1";
    slider.value = String(defaults[setting.key]);
    slider.style.width = "100%";
    slider.style.cursor = "pointer";

    slider.addEventListener("input", () => {
      const numVal = Number(slider.value);
      editor.effects[setting.key] = numVal;
      value.textContent = `${numVal}${setting.unit}`;
      applyEffects();
    });

    slider.addEventListener("change", () => {
      window.IANEditorHistory?.record?.();
    });

    sliderMap.set(setting.key, { slider, output: value, unit: setting.unit });

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function setEffects(values, recordHistory = false) {
    editor.effects = { ...defaults, ...values };

    settings.forEach(setting => {
      const entry = sliderMap.get(setting.key);
      const val = Number(editor.effects[setting.key]) || 0;
      if (entry) {
        entry.slider.value = String(val);
        entry.output.textContent = `${val}${setting.unit}`;
      }
    });

    applyEffects();

    if (recordHistory) {
      window.IANEditorHistory?.record?.();
    }
  }

  presetSelect.addEventListener("change", event => {
    const preset = presets[event.target.value];
    if (preset) {
      setEffects(preset, true);
    }
  });

  resetBtn.addEventListener("click", () => {
    presetSelect.value = "Original";
    setEffects(defaults, true);
  });

  window.IANEditorEffects = {
    set: vals => setEffects(vals, false),
    reset: () => {
      presetSelect.value = "Original";
      setEffects(defaults, true);
    },
    getCssFilterString: () => buildFilterString(editor.effects),
    presets
  };

  applyEffects();

  console.log("IAN EDITORS effects loaded.");
})();
