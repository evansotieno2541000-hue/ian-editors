
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const SNAP_DISTANCE = 0.25; // seconds
  let snappingEnabled = true;

  function getSnapPoints(excludeId) {
    const points = [0];

    (editor.clips || []).forEach(clip => {
      if (clip.id === excludeId) return;

      const start = Number(clip.start) || 0;
      const duration = Number(clip.duration) || 0;

      points.push(start);
      points.push(start + duration);
    });

    (editor.markers || []).forEach(marker => {
      points.push(Number(marker.time) || 0);
    });

    return [...new Set(points)];
  }

  function snapTime(time, excludeId) {
    const value = Math.max(0, Number(time) || 0);

    if (!snappingEnabled) return value;

    const points = getSnapPoints(excludeId);
    let closest = value;
    let smallestDifference = SNAP_DISTANCE;

    for (const point of points) {
      const difference = Math.abs(value - point);

      if (difference <= smallestDifference) {
        smallestDifference = difference;
        closest = point;
      }
    }

    return closest;
  }

  function snapClip(clip) {
    if (!clip) return null;

    const snapped = snapTime(clip.start, clip.id);
    clip.start = snapped;

    return snapped;
  }

  function setEnabled(enabled) {
    snappingEnabled = Boolean(enabled);
    updateButton();
  }

  function updateButton() {
    const button = document.getElementById("ianSnapToggle");
    if (!button) return;

    button.textContent = snappingEnabled
      ? "Snapping: ON"
      : "Snapping: OFF";

    button.style.background = snappingEnabled
      ? "#27bd89"
      : "#444";
  }

  function createControls() {
    if (document.getElementById("ianSnapControls")) return;

    const controls = document.createElement("div");
    controls.id = "ianSnapControls";
    controls.style.cssText = `
      display:flex;
      align-items:center;
      gap:8px;
      margin:8px 0;
    `;

    const button = document.createElement("button");
    button.id = "ianSnapToggle";
    button.type = "button";
    button.style.cssText = `
      border:0;
      padding:7px 12px;
      border-radius:5px;
      color:#111;
      cursor:pointer;
    `;

    button.addEventListener("click", () => {
      setEnabled(!snappingEnabled);
    });

    controls.appendChild(button);

    const timeline = document.querySelector(".timeline-scroll");
    if (timeline?.parentElement) {
      timeline.parentElement.insertBefore(controls, timeline);
    } else {
      document.body.appendChild(controls);
    }

    updateButton();
  }

  window.IANEditorSnap = {
    snapTime,
    snapClip,
    setEnabled,
    isEnabled: () => snappingEnabled,
    getSnapPoints
  };

  createControls();

  console.log("IAN EDITORS smart snapping module loaded.");
})();
