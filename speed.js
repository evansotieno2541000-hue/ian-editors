
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const video = document.getElementById("videoPreview");
  const rightPanel = document.querySelector(".right-panel");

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
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Video Speed</h3>

    <label style="font-size:12px;color:#aaa;">Playback speed</label>

    <select id="ianSpeedPreset"
      style="width:100%;padding:10px;margin-top:7px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="0.25">0.25x - Very Slow</option>
      <option value="0.5">0.5x - Slow Motion</option>
      <option value="0.75">0.75x - Smooth Slow</option>
      <option value="1" selected>1x - Normal</option>
      <option value="1.25">1.25x</option>
      <option value="1.5">1.5x</option>
      <option value="2">2x - Fast</option>
      <option value="3">3x - Very Fast</option>
      <option value="4">4x - Maximum</option>
    </select>

    <label style="display:block;margin-top:17px;font-size:12px;color:#aaa;">
      Custom speed
    </label>

    <input id="ianSpeedSlider" type="range"
      min="0.25" max="4" step="0.05" value="1"
      style="width:100%;">

    <div id="ianSpeedValue"
      style="text-align:right;font-size:13px;color:#aaa;">
      1.00x
    </div>

    <div style="display:flex;gap:8px;margin-top:14px;">
      <button id="ianSpeedReset"
        style="flex:1;padding:10px;background:#34343f;color:white;border:1px solid #555;border-radius:7px;cursor:pointer;">
        Reset
      </button>

      <button id="ianSpeedApply"
        style="flex:1;padding:10px;background:#6655dd;color:white;border:0;border-radius:7px;cursor:pointer;">
        Apply Speed
      </button>
    </div>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      Changes preview playback speed. Export speed processing is not yet connected.
    </p>
  `;

  rightPanel.appendChild(panel);

  const preset = document.getElementById("ianSpeedPreset");
  const slider = document.getElementById("ianSpeedSlider");
  const value = document.getElementById("ianSpeedValue");

  function updateSpeed(newSpeed) {
    const speed = Math.min(4, Math.max(0.25, Number(newSpeed)));

    editor.speed = speed;
    video.playbackRate = speed;

    slider.value = speed;
    preset.value = String(speed);
    value.textContent = `${speed.toFixed(2)}x`;
  }

  preset.addEventListener("change", () => {
    updateSpeed(preset.value);
  });

  slider.addEventListener("input", () => {
    updateSpeed(slider.value);
  });

  document.getElementById("ianSpeedApply").addEventListener("click", () => {
    updateSpeed(slider.value);
  });

  document.getElementById("ianSpeedReset").addEventListener("click", () => {
    updateSpeed(1);
  });

  window.IANEditorSpeed = {
    set: updateSpeed,
    get: () => editor.speed,
    reset: () => updateSpeed(1)
  };

  console.log("IAN EDITORS speed controller loaded.");
})();
