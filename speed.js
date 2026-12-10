(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});

  const video = document.getElementById("videoPreview");
  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;

  if (!video || !rightPanel) {
    console.warn("IAN Speed: Video preview or right panel not found.");
    return;
  }

  if (document.getElementById("ianSpeedPanel")) return;

  editor.speed = 1;

  const panel = document.createElement("section");
  panel.id = "ianSpeedPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:14px;
    background:#202027;
    border:1px solid #383842;
    border-radius:10px;
    color:#ffffff;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:15px;">Video Speed</h3>

    <label for="ianSpeedPreset" style="font-size:12px;color:#b4b4c2;">Playback speed</label>

    <select id="ianSpeedPreset"
      style="width:100%;padding:8px;margin-top:6px;background:#30303a;color:#ffffff;border:1px solid #444;border-radius:7px;">
      <option value="0.25">0.25x - Very Slow</option>
      <option value="0.5">0.5x - Slow Motion</option>
      <option value="0.75">0.75x - Smooth Slow</option>
      <option value="1" selected>1x - Normal</option>
      <option value="1.25">1.25x</option>
      <option value="1.5">1.5x</option>
      <option value="2">2x - Fast</option>
      <option value="3">3x - Very Fast</option>
      <option value="4">4x - Maximum</option>
      <option value="custom">Custom Speed</option>
    </select>

    <label for="ianSpeedSlider" style="display:block;margin-top:14px;font-size:12px;color:#b4b4c2;">
      Custom speed
    </label>

    <input id="ianSpeedSlider" type="range"
      min="0.25" max="4" step="0.05" value="1"
      style="width:100%;cursor:pointer;">

    <div id="ianSpeedValue"
      style="text-align:right;font-size:12px;color:#b4b4c2;margin-top:4px;">
      1.00x
    </div>

    <div style="display:flex;gap:8px;margin-top:12px;">
      <button id="ianSpeedReset" type="button"
        style="flex:1;padding:9px;background:#34343f;color:#ffffff;border:1px solid #555;border-radius:7px;cursor:pointer;">
        Reset
      </button>

      <button id="ianSpeedApply" type="button"
        style="flex:1;padding:9px;background:#6655dd;color:#ffffff;border:0;border-radius:7px;cursor:pointer;">
        Apply Speed
      </button>
    </div>

    <p style="margin:10px 0 0;font-size:11px;color:#9d9daa;line-height:1.45;">
      Updates preview playback rate and stores clip speed metadata for timeline and export sync.
    </p>
  `;

  rightPanel.appendChild(panel);

  const preset = document.getElementById("ianSpeedPreset");
  const slider = document.getElementById("ianSpeedSlider");
  const value = document.getElementById("ianSpeedValue");
  const resetBtn = document.getElementById("ianSpeedReset");
  const applyBtn = document.getElementById("ianSpeedApply");

  const presetValues = new Set(["0.25", "0.5", "0.75", "1", "1.25", "1.5", "2", "3", "4"]);

  function getSelectedClip() {
    const sel = editor.selectedClip;
    if (!sel) return null;
    if (typeof sel === "object") return sel;
    return (editor.clips || []).find(item => item.id === sel) || null;
  }

  function updateSpeed(newSpeed, recordHistory = false) {
    const num = Number(newSpeed);
    const speed = Number.isFinite(num) ? Math.min(4, Math.max(0.25, num)) : 1;
    const rounded = Math.round(speed * 100) / 100;

    editor.speed = rounded;
    video.playbackRate = rounded;

    const selectedClip = getSelectedClip();
    if (selectedClip) {
      selectedClip.playbackRate = rounded;
    }

    slider.value = String(rounded);
    value.textContent = `${rounded.toFixed(2)}x`;

    // Match exact string or normalized preset value (e.g., "1.00" -> "1")
    const normalizedStr = String(rounded);
    if (presetValues.has(normalizedStr)) {
      preset.value = normalizedStr;
    } else {
      preset.value = "custom";
    }

    if (recordHistory) {
      window.IANEditorHistory?.record?.();
    }
  }

  preset.addEventListener("change", () => {
    if (preset.value !== "custom") {
      updateSpeed(Number(preset.value), true);
    }
  });

  slider.addEventListener("input", () => {
    updateSpeed(Number(slider.value), false);
  });

  slider.addEventListener("change", () => {
    updateSpeed(Number(slider.value), true);
  });

  applyBtn.addEventListener("click", () => {
    updateSpeed(Number(slider.value), true);
  });

  resetBtn.addEventListener("click", () => {
    updateSpeed(1, true);
  });

  window.IANEditorSpeed = {
    set: speed => updateSpeed(speed, false),
    get: () => editor.speed,
    reset: () => updateSpeed(1, true)
  };

  console.log("IAN EDITORS speed controller loaded.");
})();
