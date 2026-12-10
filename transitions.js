
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  editor.transitions = editor.transitions || {};

  const stage = document.getElementById("previewStage");
  const video = document.getElementById("videoPreview");

  if (!stage || !video) {
    console.warn("IAN Transitions: Preview elements not found.");
    return;
  }

  const existing = document.getElementById("ianTransitionsPanel");
  if (existing) return;

  const rightPanel = document.querySelector(".right-panel");

  if (!rightPanel) return;

  const panel = document.createElement("section");
  panel.id = "ianTransitionsPanel";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Video Transitions</h3>

    <label style="display:block;font-size:12px;color:#aaa;margin-bottom:6px;">
      Choose Transition
    </label>

    <select id="ianTransitionType"
      style="width:100%;padding:10px;background:#30303a;color:white;border:1px solid #444;border-radius:7px;">
      <option value="none">None</option>
      <option value="fade">Fade</option>
      <option value="zoom">Zoom</option>
      <option value="slide-left">Slide Left</option>
      <option value="slide-right">Slide Right</option>
      <option value="rotate">Rotate</option>
      <option value="blur">Blur</option>
    </select>

    <label style="display:block;font-size:12px;color:#aaa;margin:16px 0 6px;">
      Duration
    </label>

    <input id="ianTransitionDuration"
      type="range" min="200" max="3000" step="100" value="800"
      style="width:100%;">

    <div id="ianTransitionDurationLabel"
      style="font-size:12px;color:#aaa;text-align:right;">
      0.8 seconds
    </div>

    <button id="ianApplyTransition"
      style="width:100%;padding:10px;margin-top:14px;background:#6655dd;color:white;border:0;border-radius:7px;cursor:pointer;">
      Preview Transition
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;margin:12px 0 0;">
      Preview animation only. Timeline and export integration will be added later.
    </p>
  `;

  rightPanel.appendChild(panel);

  const typeInput = document.getElementById("ianTransitionType");
  const durationInput = document.getElementById("ianTransitionDuration");
  const durationLabel = document.getElementById("ianTransitionDurationLabel");
  const applyButton = document.getElementById("ianApplyTransition");

  let activeAnimation = null;

  const animations = {
    fade: [
      { opacity: 0.1 },
      { opacity: 1 }
    ],
    zoom: [
      { transform: "scale(0.65)", opacity: 0.3 },
      { transform: "scale(1)", opacity: 1 }
    ],
    "slide-left": [
      { transform: "translateX(100%)", opacity: 0.3 },
      { transform: "translateX(0)", opacity: 1 }
    ],
    "slide-right": [
      { transform: "translateX(-100%)", opacity: 0.3 },
      { transform: "translateX(0)", opacity: 1 }
    ],
    rotate: [
      { transform: "rotate(-12deg) scale(0.8)", opacity: 0.3 },
      { transform: "rotate(0deg) scale(1)", opacity: 1 }
    ],
    blur: [
      { filter: "blur(15px)", opacity: 0.3 },
      { filter: "blur(0px)", opacity: 1 }
    ]
  };

  durationInput.addEventListener("input", () => {
    durationLabel.textContent =
      `${(Number(durationInput.value) / 1000).toFixed(1)} seconds`;
  });

  function previewTransition() {
    const type = typeInput.value;
    const duration = Number(durationInput.value);

    if (activeAnimation) {
      activeAnimation.cancel();
      activeAnimation = null;
    }

    if (type === "none") {
      video.style.opacity = "1";
      video.style.transform = "none";
      video.style.filter = "none";
      return;
    }

    const frames = animations[type];

    if (!frames) return;

    // Animate the video preview without changing its source.
    activeAnimation = video.animate(frames, {
      duration,
      easing: "ease-in-out",
      fill: "none"
    });

    editor.transitions.lastPreview = {
      type,
      duration
    };
  }

  applyButton.addEventListener("click", previewTransition);

  window.IANEditorTransitions = {
    preview: previewTransition,
    cancel() {
      if (activeAnimation) activeAnimation.cancel();
      activeAnimation = null;
    },
    getSettings() {
      return {
        type: typeInput.value,
        duration: Number(durationInput.value)
      };
    }
  };

  console.log("IAN EDITORS transitions loaded.");
})();
