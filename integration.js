
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const modules = [
    ["Timeline", "IANEditorTimeline"],
    ["Playback", "IANEditorPlayback"],
    ["Audio", "IANEditorAudio"],
    ["Audio Mixer", "IANEditorMixer"],
    ["Effects", "IANEditorEffects"],
    ["Transitions", "IANEditorTransitions"],
    ["Text Editor", "IANEditorText"],
    ["Stickers", "IANEditorStickers"],
    ["Video Speed", "IANEditorSpeed"],
    ["Undo / Redo", "IANEditorHistory"],
    ["Keyboard Controls", "IANEditorKeyboard"],
    ["Transform", "IANEditorTransform"],
    ["Crop", "IANEditorCrop"],
    ["Color Correction", "IANEditorColor"],
    ["Waveform", "IANEditorWaveform"],
    ["Markers", "IANEditorMarkers"],
    ["Subtitles", "IANEditorSubtitles"],
    ["Smart Snapping", "IANEditorSnap"],
    ["Backup", "IANEditorBackup"]
  ];

  function createStatusPanel() {
    if (document.getElementById("ianIntegrationPanel")) return;

    const panel = document.createElement("section");
    panel.id = "ianIntegrationPanel";
    panel.style.cssText = `
      padding:12px;
      margin:12px 0;
      background:#202020;
      color:white;
      border-radius:8px;
      font-size:12px;
    `;

    const heading = document.createElement("h3");
    heading.textContent = "Editor Module Status";

    const description = document.createElement("p");
    description.textContent =
      "Shows which editor modules are available.";

    const list = document.createElement("div");
    list.id = "ianModuleStatus";

    const refresh = document.createElement("button");
    refresh.textContent = "Refresh Status";
    refresh.style.cssText = `
      padding:7px 12px;
      margin-top:10px;
      border:0;
      border-radius:5px;
      background:#27bd89;
      cursor:pointer;
    `;

    refresh.addEventListener("click", renderStatus);

    panel.append(heading, description, list, refresh);

    const target = document.querySelector(".right-panel");
    if (target) target.appendChild(panel);
  }

  function renderStatus() {
    const list = document.getElementById("ianModuleStatus");
    if (!list) return;

    list.replaceChildren();

    modules.forEach(([name, key]) => {
      const loaded = Boolean(window[key]);

      const row = document.createElement("div");
      row.style.cssText = `
        display:flex;
        justify-content:space-between;
        padding:6px 0;
        border-bottom:1px solid #383838;
      `;

      const title = document.createElement("span");
      title.textContent = name;

      const status = document.createElement("span");
      status.textContent = loaded ? "Loaded" : "Not detected";
      status.style.color = loaded ? "#37c994" : "#ffbd4a";

      row.append(title, status);
      list.appendChild(row);
    });
  }

  function refreshEditor() {
    window.renderTimeline?.();
    window.IANEditorMarkers?.render?.();
    window.IANEditorSubtitles?.render?.();
    window.IANEditorSubtitles?.update?.();

    renderStatus();
  }

  function connectEvents() {
    const video = document.getElementById("videoPreview");

    if (video && !video.dataset.ianIntegrationConnected) {
      video.dataset.ianIntegrationConnected = "true";

      video.addEventListener("timeupdate", () => {
        window.IANEditorSubtitles?.update?.(video.currentTime);
      });

      video.addEventListener("seeked", () => {
        window.IANEditorSubtitles?.update?.(video.currentTime);
      });
    }

    document.addEventListener("ian-editor-updated", refreshEditor);
  }

  function start() {
    createStatusPanel();
    connectEvents();
    refreshEditor();

    console.log("IAN EDITORS integration loaded.");
  }

  window.IANEditorIntegration = {
    refresh: refreshEditor,
    renderStatus,
    modules
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
