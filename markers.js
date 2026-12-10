
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  editor.markers = editor.markers || [];

  const timeline = document.querySelector(".timeline-scroll");
  const ruler = document.getElementById("timelineRuler");

  if (!timeline || !ruler) {
    console.warn("Timeline elements were not found.");
    return;
  }

  const style = document.createElement("style");
  style.textContent = `
    .ian-marker {
      position:absolute;
      top:0;
      width:2px;
      height:100%;
      background:#ffbd4a;
      z-index:20;
      pointer-events:none;
    }

    .ian-marker::before {
      content:"";
      position:absolute;
      top:0;
      left:-5px;
      border-left:6px solid transparent;
      border-right:6px solid transparent;
      border-top:10px solid #ffbd4a;
    }

    .ian-marker-label {
      position:absolute;
      top:12px;
      left:5px;
      background:#ffbd4a;
      color:#171717;
      padding:2px 5px;
      border-radius:3px;
      font-size:10px;
      white-space:nowrap;
    }

    .ian-marker-controls {
      display:flex;
      gap:6px;
      flex-wrap:wrap;
      margin:10px 0;
    }

    .ian-marker-controls button {
      padding:7px 10px;
      border:1px solid #444;
      border-radius:5px;
      background:#292929;
      color:white;
      cursor:pointer;
    }

    .ian-marker-item {
      display:flex;
      justify-content:space-between;
      gap:8px;
      padding:7px;
      margin:5px 0;
      background:#252525;
      border-radius:5px;
      font-size:12px;
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "ianMarkerPanel";
  panel.innerHTML = `
    <h3>Timeline Markers</h3>
    <div class="ian-marker-controls">
      <button type="button" id="ianAddMarker">+ Add Marker</button>
      <button type="button" id="ianClearMarkers">Clear All</button>
    </div>
    <div id="ianMarkerList"></div>
  `;

  const rightPanel = document.querySelector(".right-panel");
  if (rightPanel) {
    rightPanel.appendChild(panel);
  }

  function currentTime() {
    const video = document.getElementById("videoPreview");

    if (video && !video.paused) {
      return video.currentTime || 0;
    }

    return window.IANEditorTimeline?.getCurrentTime?.() || 0;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1).padStart(4, "0");
    return `${mins}:${secs}`;
  }

  function getPixelsPerSecond() {
    return window.IANEditorTimeline?.pixelsPerSecond || 50;
  }

  function render() {
    timeline.querySelectorAll(".ian-marker").forEach(el => el.remove());

    editor.markers.forEach(marker => {
      const line = document.createElement("div");
      line.className = "ian-marker";
      line.style.left = `${115 + marker.time * getPixelsPerSecond()}px`;

      const label = document.createElement("span");
      label.className = "ian-marker-label";
      label.textContent = marker.label;

      line.appendChild(label);
      timeline.appendChild(line);
    });

    const list = document.getElementById("ianMarkerList");
    if (!list) return;

    list.replaceChildren();

    editor.markers.forEach(marker => {
      const item = document.createElement("div");
      item.className = "ian-marker-item";

      const name = document.createElement("span");
      name.textContent = `${marker.label} — ${formatTime(marker.time)}`;

      const go = document.createElement("button");
      go.type = "button";
      go.textContent = "Go";
      go.addEventListener("click", () => {
        window.IANEditorPlayback?.seek?.(marker.time);
        const video = document.getElementById("videoPreview");
        if (video) video.currentTime = marker.time;
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        editor.markers = editor.markers.filter(m => m.id !== marker.id);
        render();
      });

      item.append(name, go, remove);
      list.appendChild(item);
    });
  }

  function addMarker(label = `Marker ${editor.markers.length + 1}`) {
    const marker = {
      id: `marker-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      label,
      time: currentTime()
    };

    editor.markers.push(marker);
    render();
    return marker;
  }

  document.getElementById("ianAddMarker")
    ?.addEventListener("click", () => {
      const label = prompt("Enter a marker name:");
      if (label === null) return;
      addMarker(label.trim() || `Marker ${editor.markers.length + 1}`);
    });

  document.getElementById("ianClearMarkers")
    ?.addEventListener("click", () => {
      if (!confirm("Remove all timeline markers?")) return;
      editor.markers = [];
      render();
    });

  window.IANEditorMarkers = {
    add: addMarker,
    render,
    getAll: () => [...editor.markers]
  };

  render();
  console.log("IAN EDITORS markers module loaded.");
})();
