(() => {
  "use strict";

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
    ["Backup", "IANEditorBackup"],
    ["Project", "IANEditorProject"],
    ["Export", "IANEditorExport"]
  ];

  function getRightPanelTarget() {
    return (
      document.querySelector(".properties-panel") ||
      document.querySelector(".right-panel") ||
      document.querySelectorAll("aside.editor-panel")[1] ||
      null
    );
  }

  function createStatusPanel() {
    if (document.getElementById("ianIntegrationPanel")) return;

    const target = getRightPanelTarget();
    if (!target) {
      console.warn("IAN Integration: Right panel not found.");
      return;
    }

    const panel = document.createElement("section");
    panel.id = "ianIntegrationPanel";
    panel.style.cssText = `
      padding:14px;
      margin:16px 0 0;
      background:#202027;
      border:1px solid #383842;
      color:#ffffff;
      border-radius:10px;
      font-size:12px;
    `;

    const heading = document.createElement("h3");
    heading.textContent = "Editor Module Status";
    heading.style.cssText = "margin:0 0 6px;font-size:15px;";

    const description = document.createElement("p");
    description.textContent = "Shows which editor modules are loaded.";
    description.style.cssText = "margin:0 0 10px;font-size:11px;color:#b4b4c2;";

    const list = document.createElement("div");
    list.id = "ianModuleStatus";

    const refresh = document.createElement("button");
    refresh.type = "button";
    refresh.textContent = "Refresh Status";
    refresh.style.cssText = `
      width:100%;
      padding:8px 12px;
      margin-top:10px;
      border:0;
      border-radius:6px;
      background:#27bd89;
      color:#09130f;
      font-weight:600;
      cursor:pointer;
    `;

    refresh.addEventListener("click", () => refreshEditor());

    panel.append(heading, description, list, refresh);
    target.appendChild(panel);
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
        align-items:center;
        padding:5px 0;
        border-bottom:1px solid #32323c;
      `;

      const title = document.createElement("span");
      title.textContent = name;

      const status = document.createElement("span");
      status.textContent = loaded ? "Loaded" : "Not detected";
      status.style.color = loaded ? "#37c994" : "#ffbd4a";
      status.style.fontWeight = "600";

      row.append(title, status);
      list.appendChild(row);
    });
  }

  function getActiveTime() {
    if (window.IANEditorPlayback?.getTime) {
      return window.IANEditorPlayback.getTime();
    }
    if (window.IANEditorTimeline?.getCurrentTime) {
      return window.IANEditorTimeline.getCurrentTime();
    }
    const video = document.getElementById("videoPreview");
    return video ? video.currentTime || 0 : 0;
  }

  function refreshEditor() {
    const currentTime = getActiveTime();

    window.renderTimeline?.();
    window.IANEditorWaveform?.refreshAll?.();
    window.IANEditorMarkers?.render?.();
    window.IANEditorSubtitles?.render?.();
    window.IANEditorSubtitles?.update?.(currentTime);

    if (window.IANEditorColor?.apply) {
      window.IANEditorColor.apply(false);
    } else if (window.IANEditorEffects?.set) {
      window.IANEditorEffects.set(editor.effects || {});
    }

    renderStatus();
  }

  function connectEvents() {
    const video = document.getElementById("videoPreview");

    if (video && !video.dataset.ianIntegrationConnected) {
      video.dataset.ianIntegrationConnected = "true";

      const syncSubtitlesFromVideo = () => {
        const time = window.IANEditorPlayback?.getTime
          ? window.IANEditorPlayback.getTime()
          : video.currentTime || 0;
        window.IANEditorSubtitles?.update?.(time);
      };

      video.addEventListener("timeupdate", syncSubtitlesFromVideo);
      video.addEventListener("seeked", syncSubtitlesFromVideo);
    }

    if (!document.body.dataset.ianIntegrationListeners) {
      document.body.dataset.ianIntegrationListeners = "true";
      document.addEventListener("ian-editor-updated", refreshEditor);
      window.addEventListener("load", () => {
        createStatusPanel();
        refreshEditor();
      });
    }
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
