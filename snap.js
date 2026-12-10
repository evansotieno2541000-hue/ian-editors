(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});

  let snapDistance = 0.25; // seconds
  let snappingEnabled =
    typeof editor.snappingEnabled === "boolean" ? editor.snappingEnabled : true;
  editor.snappingEnabled = snappingEnabled;

  function getPlayheadTime() {
    if (typeof window.IANEditorPlayback?.getTime === "function") {
      const t = Number(window.IANEditorPlayback.getTime());
      if (Number.isFinite(t)) return Math.max(0, t);
    }
    if (typeof window.IANEditorTimeline?.getCurrentTime === "function") {
      const t = Number(window.IANEditorTimeline.getCurrentTime());
      if (Number.isFinite(t)) return Math.max(0, t);
    }
    const video = document.getElementById("videoPreview");
    return video && Number.isFinite(video.currentTime)
      ? Math.max(0, video.currentTime)
      : null;
  }

  function getSnapPoints(excludeId) {
    const points = [0];

    const playhead = getPlayheadTime();
    if (playhead !== null) {
      points.push(playhead);
    }

    (Array.isArray(editor.clips) ? editor.clips : []).forEach(clip => {
      if (!clip || clip.id === excludeId) return;

      const start = Number(clip.start) || 0;
      const duration = Math.max(0, Number(clip.duration) || 0);

      points.push(start);
      points.push(start + duration);
    });

    (Array.isArray(editor.markers) ? editor.markers : []).forEach(marker => {
      if (marker && Number.isFinite(Number(marker.time))) {
        points.push(Number(marker.time));
      }
    });

    return [...new Set(points.filter(p => Number.isFinite(p) && p >= 0))];
  }

  function snapTime(time, excludeId) {
    const value = Math.max(0, Number(time) || 0);

    if (!snappingEnabled) return value;

    const points = getSnapPoints(excludeId);
    let closest = value;
    let smallestDifference = snapDistance;

    for (const point of points) {
      const difference = Math.abs(value - point);

      if (difference <= smallestDifference) {
        smallestDifference = difference;
        closest = point;
      }
    }

    return Math.round(closest * 1000) / 1000;
  }

  function snapClip(clip, recordHistory = false) {
    if (!clip) return null;

    const originalStart = Math.max(0, Number(clip.start) || 0);
    const duration = Math.max(0, Number(clip.duration) || 0);

    if (!snappingEnabled) {
      clip.start = originalStart;
      return originalStart;
    }

    const points = getSnapPoints(clip.id);
    let bestStart = originalStart;
    let smallestDiff = snapDistance;

    // Check start edge against snap points
    for (const point of points) {
      const diff = Math.abs(originalStart - point);
      if (diff <= smallestDiff) {
        smallestDiff = diff;
        bestStart = point;
      }
    }

    // Also check end edge against snap points if clip has duration
    if (duration > 0) {
      const currentEnd = originalStart + duration;
      for (const point of points) {
        const candidateStart = point - duration;
        if (candidateStart < 0) continue;

        const diff = Math.abs(currentEnd - point);
        if (diff <= smallestDiff) {
          smallestDiff = diff;
          bestStart = candidateStart;
        }
      }
    }

    const snappedStart = Math.round(Math.max(0, bestStart) * 1000) / 1000;
    const changed = snappedStart !== originalStart;
    clip.start = snappedStart;

    if (changed && recordHistory) {
      window.IANEditorHistory?.record?.();
    }

    return snappedStart;
  }

  function updateButton() {
    const button = document.getElementById("ianSnapToggle");
    if (!button) return;

    button.textContent = snappingEnabled ? "Snapping: ON" : "Snapping: OFF";
    button.style.background = snappingEnabled ? "#27bd89" : "#3a3d4b";
    button.style.color = snappingEnabled ? "#111111" : "#f5f6fa";
  }

  function setEnabled(enabled) {
    snappingEnabled = Boolean(enabled);
    editor.snappingEnabled = snappingEnabled;
    updateButton();
  }

  function setThreshold(seconds) {
    const val = Number(seconds);
    if (Number.isFinite(val) && val >= 0) {
      snapDistance = val;
    }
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
      border-radius:6px;
      font-weight:600;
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
    setThreshold,
    isEnabled: () => snappingEnabled,
    getThreshold: () => snapDistance,
    getSnapPoints
  };

  createControls();

  console.log("IAN EDITORS smart snapping module loaded.");
})();
