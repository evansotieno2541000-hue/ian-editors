(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});
  editor.subtitles = Array.isArray(editor.subtitles) ? editor.subtitles : [];

  const captionLayer = document.getElementById("captionLayer");
  const rightPanel =
    document.querySelector(".properties-panel") ||
    document.querySelector(".right-panel") ||
    document.querySelectorAll("aside.editor-panel")[1] ||
    null;
  const video = document.getElementById("videoPreview");

  if (!captionLayer || !rightPanel) {
    console.warn("Subtitle editor could not find its required elements.");
    return;
  }

  if (document.getElementById("ianSubtitlePanel")) return;

  const panel = document.createElement("section");
  panel.id = "ianSubtitlePanel";
  panel.innerHTML = `
    <h3>Subtitle Editor</h3>

    <label for="ianSubtitleText">Subtitle text</label>
    <textarea id="ianSubtitleText"
      placeholder="Type your subtitle..."></textarea>

    <label for="ianSubtitleStart">Start time (seconds)</label>
    <input id="ianSubtitleStart" type="number"
      min="0" step="0.1" value="0">

    <label for="ianSubtitleDuration">Duration (seconds)</label>
    <input id="ianSubtitleDuration" type="number"
      min="0.1" step="0.1" value="3">

    <label for="ianSubtitleColor">Text color</label>
    <input id="ianSubtitleColor" type="color" value="#ffffff">

    <label for="ianSubtitleSize">Text size</label>
    <input id="ianSubtitleSize" type="number"
      min="12" max="80" value="28">

    <button type="button" id="ianAddSubtitle">Add Subtitle</button>

    <h4>Your Subtitles</h4>
    <div id="ianSubtitleList"></div>
  `;

  rightPanel.appendChild(panel);

  const style = document.createElement("style");
  style.textContent = `
    #ianSubtitlePanel {
      margin-top:18px;
      padding:14px;
      background:#202027;
      border:1px solid #383842;
      border-radius:10px;
      color:#ffffff;
    }

    #ianSubtitlePanel h3 {
      margin:0 0 8px;
      font-size:15px;
    }

    #ianSubtitlePanel h4 {
      margin:14px 0 6px;
      font-size:13px;
      color:#d4d4df;
    }

    #ianSubtitlePanel label {
      display:block;
      margin-top:9px;
      font-size:12px;
      color:#b4b4c2;
    }

    #ianSubtitlePanel input,
    #ianSubtitlePanel textarea {
      box-sizing:border-box;
      width:100%;
      margin-top:4px;
      padding:7px;
      background:#30303a;
      color:#ffffff;
      border:1px solid #4c4c5c;
      border-radius:6px;
    }

    #ianSubtitlePanel button {
      margin-top:10px;
      padding:7px 11px;
      background:#27bd89;
      color:#111111;
      font-weight:600;
      border:0;
      border-radius:6px;
      cursor:pointer;
    }

    .ian-subtitle-item {
      padding:8px;
      margin-top:7px;
      background:#2c2c36;
      border:1px solid #3d3d4b;
      border-radius:6px;
      font-size:12px;
    }

    .ian-subtitle-actions {
      display:flex;
      gap:6px;
      margin-top:6px;
    }

    .ian-subtitle-preview {
      position:absolute;
      left:5%;
      width:90%;
      bottom:9%;
      text-align:center;
      color:#ffffff;
      font-weight:bold;
      text-shadow:2px 2px 4px rgba(0, 0, 0, 0.9);
      pointer-events:none;
      white-space:pre-wrap;
      z-index:100;
    }
  `;
  document.head.appendChild(style);

  let selectedId = null;

  function getTime() {
    if (window.IANEditorPlayback?.getTime) {
      return window.IANEditorPlayback.getTime();
    }
    if (window.IANEditorTimeline?.getCurrentTime) {
      return window.IANEditorTimeline.getCurrentTime();
    }
    return video ? video.currentTime || 0 : 0;
  }

  function ensureSubtitleElement(subtitle) {
    let element = captionLayer.querySelector(
      `[data-ian-subtitle-id="${CSS.escape(String(subtitle.id))}"]`
    );

    if (!element) {
      element = document.createElement("div");
      element.className = "ian-subtitle-preview";
      element.dataset.ianSubtitleId = subtitle.id;
      captionLayer.appendChild(element);
    }

    element.textContent = subtitle.text;
    element.style.color = subtitle.color || "#ffffff";
    element.style.fontSize = `${Number(subtitle.size) || 28}px`;

    return element;
  }

  function syncAllSubtitleElements() {
    const activeIds = new Set((editor.subtitles || []).map(s => String(s.id)));

    captionLayer.querySelectorAll(".ian-subtitle-preview").forEach(el => {
      const id = el.dataset.ianSubtitleId;
      if (!activeIds.has(String(id))) {
        el.remove();
      }
    });

    (editor.subtitles || []).forEach(sub => {
      ensureSubtitleElement(sub);
    });
  }

  function update(time = getTime()) {
    syncAllSubtitleElements();

    const safeTime = Number.isFinite(time) ? time : 0;

    (editor.subtitles || []).forEach(subtitle => {
      const element = captionLayer.querySelector(
        `[data-ian-subtitle-id="${CSS.escape(String(subtitle.id))}"]`
      );
      if (!element) return;

      const start = Number(subtitle.start) || 0;
      const end = start + (Number(subtitle.duration) || 0);
      const visible = safeTime >= start && safeTime <= end;

      element.style.display = visible ? "block" : "none";
    });
  }

  function syncTimelineClipForSubtitle(subtitle) {
    editor.clips = Array.isArray(editor.clips) ? editor.clips : [];
    const existingClip = editor.clips.find(c => c.id === subtitle.id);

    if (existingClip) {
      existingClip.start = subtitle.start;
      existingClip.duration = subtitle.duration;
      existingClip.text = subtitle.text;
      existingClip.name = `Subtitle: ${subtitle.text.slice(0, 20)}`;
      existingClip.trackName = "textTrack";
    } else {
      editor.clips.push({
        id: subtitle.id,
        type: "text",
        trackName: "textTrack",
        name: `Subtitle: ${subtitle.text.slice(0, 20)}`,
        start: subtitle.start,
        duration: subtitle.duration,
        text: subtitle.text,
        subtitle: true
      });
    }
  }

  function renderList() {
    const list = document.getElementById("ianSubtitleList");
    if (!list) return;

    list.replaceChildren();
    syncAllSubtitleElements();

    (editor.subtitles || []).forEach(subtitle => {
      const item = document.createElement("div");
      item.className = "ian-subtitle-item";

      const startVal = Number(subtitle.start) || 0;
      const endVal = startVal + (Number(subtitle.duration) || 0);

      const description = document.createElement("div");
      description.textContent =
        `${subtitle.text} (${startVal.toFixed(1)}s – ${endVal.toFixed(1)}s)`;

      const actions = document.createElement("div");
      actions.className = "ian-subtitle-actions";

      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => {
        document.getElementById("ianSubtitleText").value = subtitle.text || "";
        document.getElementById("ianSubtitleStart").value = startVal;
        document.getElementById("ianSubtitleDuration").value = Number(subtitle.duration) || 3;
        document.getElementById("ianSubtitleColor").value = subtitle.color || "#ffffff";
        document.getElementById("ianSubtitleSize").value = Number(subtitle.size) || 28;
        document.getElementById("ianAddSubtitle").textContent = "Update Subtitle";
        selectedId = subtitle.id;
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        captionLayer
          .querySelector(`[data-ian-subtitle-id="${CSS.escape(String(subtitle.id))}"]`)
          ?.remove();

        editor.subtitles = (editor.subtitles || []).filter(
          entry => entry.id !== subtitle.id
        );

        editor.clips = (editor.clips || []).filter(
          clip => clip.id !== subtitle.id
        );

        if (selectedId === subtitle.id) {
          selectedId = null;
          document.getElementById("ianAddSubtitle").textContent = "Add Subtitle";
        }

        renderList();
        update();
        window.renderTimeline?.();
        window.IANEditorHistory?.record?.();
      });

      actions.append(edit, remove);
      item.append(description, actions);
      list.appendChild(item);
    });
  }

  function saveSubtitle() {
    const textInput = document.getElementById("ianSubtitleText");
    const startInput = document.getElementById("ianSubtitleStart");
    const durationInput = document.getElementById("ianSubtitleDuration");
    const colorInput = document.getElementById("ianSubtitleColor");
    const sizeInput = document.getElementById("ianSubtitleSize");
    const submitBtn = document.getElementById("ianAddSubtitle");

    const text = (textInput?.value || "").trim();
    const start = Number(startInput?.value);
    const duration = Number(durationInput?.value);
    const color = colorInput?.value || "#ffffff";
    const size = Number(sizeInput?.value);

    if (!text) {
      alert("Please enter subtitle text.");
      return;
    }

    if (!Number.isFinite(start) || start < 0 ||
        !Number.isFinite(duration) || duration <= 0) {
      alert("Please enter a valid start time and duration.");
      return;
    }

    if (!Number.isFinite(size) || size < 12 || size > 80) {
      alert("Text size must be between 12 and 80.");
      return;
    }

    let subtitle = selectedId
      ? (editor.subtitles || []).find(entry => entry.id === selectedId)
      : null;

    if (subtitle) {
      Object.assign(subtitle, { text, start, duration, color, size });
    } else {
      subtitle = {
        id: `subtitle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        start,
        duration,
        color,
        size
      };
      editor.subtitles.push(subtitle);
    }

    syncTimelineClipForSubtitle(subtitle);
    ensureSubtitleElement(subtitle);

    selectedId = null;
    if (submitBtn) submitBtn.textContent = "Add Subtitle";
    if (textInput) textInput.value = "";

    renderList();
    update();
    window.renderTimeline?.();
    window.IANEditorHistory?.record?.();
  }

  document.getElementById("ianAddSubtitle")
    .addEventListener("click", saveSubtitle);

  if (video) {
    video.addEventListener("timeupdate", () => update(getTime()));
    video.addEventListener("seeked", () => update(getTime()));
    video.addEventListener("pause", () => update(getTime()));
  }

  window.IANEditorSubtitles = {
    add: saveSubtitle,
    update,
    render: renderList,
    getAll: () => [...(editor.subtitles || [])]
  };

  renderList();
  update();

  console.log("IAN EDITORS subtitle module loaded.");
})();
