
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  editor.subtitles = editor.subtitles || [];

  const captionLayer = document.getElementById("captionLayer");
  const rightPanel = document.querySelector(".right-panel");
  const video = document.getElementById("videoPreview");

  if (!captionLayer || !rightPanel) {
    console.warn("Subtitle editor could not find its required elements.");
    return;
  }

  const panel = document.createElement("section");
  panel.id = "ianSubtitlePanel";
  panel.innerHTML = `
    <h3>Subtitle Editor</h3>

    <label>Subtitle text</label>
    <textarea id="ianSubtitleText"
      placeholder="Type your subtitle..."></textarea>

    <label>Start time (seconds)</label>
    <input id="ianSubtitleStart" type="number"
      min="0" step="0.1" value="0">

    <label>Duration (seconds)</label>
    <input id="ianSubtitleDuration" type="number"
      min="0.1" step="0.1" value="3">

    <label>Text color</label>
    <input id="ianSubtitleColor" type="color" value="#ffffff">

    <label>Text size</label>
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
      padding:12px;
      background:#202020;
      border-radius:8px;
      color:white;
    }

    #ianSubtitlePanel label {
      display:block;
      margin-top:9px;
      font-size:12px;
    }

    #ianSubtitlePanel input,
    #ianSubtitlePanel textarea {
      box-sizing:border-box;
      width:100%;
      margin-top:4px;
      padding:7px;
      background:#303030;
      color:white;
      border:1px solid #555;
      border-radius:5px;
    }

    #ianSubtitlePanel button {
      margin-top:10px;
      padding:8px 12px;
      background:#27bd89;
      color:#111;
      border:0;
      border-radius:5px;
      cursor:pointer;
    }

    .ian-subtitle-item {
      padding:8px;
      margin-top:7px;
      background:#303030;
      border-radius:5px;
      font-size:12px;
    }

    .ian-subtitle-preview {
      position:absolute;
      left:5%;
      width:90%;
      bottom:9%;
      text-align:center;
      color:white;
      font-weight:bold;
      text-shadow:2px 2px 4px black;
      pointer-events:none;
      white-space:pre-wrap;
      z-index:100;
    }
  `;
  document.head.appendChild(style);

  function getTime() {
    if (video && !video.paused) return video.currentTime;
    return window.IANEditorTimeline?.getCurrentTime?.() || 0;
  }

  function update(time = getTime()) {
    editor.subtitles.forEach(subtitle => {
      const element = document.querySelector(
        `[data-ian-subtitle-id="${subtitle.id}"]`
      );

      if (!element) return;

      const visible =
        time >= subtitle.start &&
        time < subtitle.start + subtitle.duration;

      element.style.display = visible ? "block" : "none";
    });
  }

  function renderList() {
    const list = document.getElementById("ianSubtitleList");
    list.replaceChildren();

    editor.subtitles.forEach(subtitle => {
      const item = document.createElement("div");
      item.className = "ian-subtitle-item";

      const description = document.createElement("div");
      description.textContent =
        `${subtitle.text} (${subtitle.start}s – ` +
        `${subtitle.start + subtitle.duration}s)`;

      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.addEventListener("click", () => {
        document.getElementById("ianSubtitleText").value = subtitle.text;
        document.getElementById("ianSubtitleStart").value = subtitle.start;
        document.getElementById("ianSubtitleDuration").value =
          subtitle.duration;
        document.getElementById("ianSubtitleColor").value = subtitle.color;
        document.getElementById("ianSubtitleSize").value = subtitle.size;

        selectedId = subtitle.id;
      });

      const remove = document.createElement("button");
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        document.querySelector(
          `[data-ian-subtitle-id="${subtitle.id}"]`
        )?.remove();

        editor.subtitles = editor.subtitles.filter(
          item => item.id !== subtitle.id
        );

        editor.clips = (editor.clips || []).filter(
          clip => clip.id !== subtitle.id
        );

        if (selectedId === subtitle.id) selectedId = null;
        renderList();
      });

      item.append(description, edit, remove);
      list.appendChild(item);
    });
  }

  let selectedId = null;

  function saveSubtitle() {
    const text = document.getElementById("ianSubtitleText").value.trim();
    const start = Number(document.getElementById("ianSubtitleStart").value);
    const duration = Number(
      document.getElementById("ianSubtitleDuration").value
    );
    const color = document.getElementById("ianSubtitleColor").value;
    const size = Number(document.getElementById("ianSubtitleSize").value);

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

    let subtitle = editor.subtitles.find(
      item => item.id === selectedId
    );

    if (subtitle) {
      Object.assign(subtitle, { text, start, duration, color, size });
    } else {
      subtitle = {
        id: `subtitle-${Date.now()}`,
        text,
        start,
        duration,
        color,
        size
      };

      editor.subtitles.push(subtitle);

      editor.clips = editor.clips || [];
      editor.clips.push({
        id: subtitle.id,
        type: "text",
        trackName: "textTrack",
        name: `Subtitle: ${text.slice(0, 20)}`,
        start,
        duration,
        text,
        subtitle: true
      });
    }

    let element = document.querySelector(
      `[data-ian-subtitle-id="${subtitle.id}"]`
    );

    if (!element) {
      element = document.createElement("div");
      element.className = "ian-subtitle-preview";
      element.dataset.ianSubtitleId = subtitle.id;
      captionLayer.appendChild(element);
    }

    element.textContent = text;
    element.style.color = color;
    element.style.fontSize = `${size}px`;

    selectedId = null;
    renderList();
    update();
    window.renderTimeline?.();
  }

  document.getElementById("ianAddSubtitle")
    .addEventListener("click", saveSubtitle);

  if (video) {
    video.addEventListener("timeupdate", () => update(video.currentTime));
    video.addEventListener("seeked", () => update(video.currentTime));
    video.addEventListener("pause", () => update(video.currentTime));
  }

  window.IANEditorSubtitles = {
    add: saveSubtitle,
    update,
    render: renderList,
    getAll: () => [...editor.subtitles]
  };

  renderList();
  update();

  console.log("IAN EDITORS subtitle module loaded.");
})();
