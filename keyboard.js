
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  function isTyping(event) {
    const element = event.target;

    return element &&
      (element.isContentEditable ||
       ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName));
  }

  function showMessage(message) {
    let toast = document.getElementById("ianKeyboardToast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ianKeyboardToast";

      toast.style.cssText = `
        position:fixed;
        bottom:25px;
        left:50%;
        transform:translateX(-50%);
        padding:12px 18px;
        background:#292933;
        color:white;
        border:1px solid #555;
        border-radius:8px;
        z-index:99999;
        font-size:13px;
      `;

      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(toast._timer);

    toast._timer = setTimeout(() => {
      toast.style.display = "none";
    }, 1800);
  }

  function selectedClip() {
    return editor.clips?.find(
      clip => clip.id === editor.selectedClip
    );
  }

  function deleteSelected() {
    const clip = selectedClip();

    if (!clip) {
      showMessage("Select a timeline clip first.");
      return;
    }

    if (clip.element) clip.element.remove();

    editor.clips = editor.clips.filter(
      item => item.id !== clip.id
    );

    editor.selectedClip = null;

    window.renderTimeline?.();
    window.IANEditorHistory?.record();

    showMessage("Clip deleted.");
  }

  function splitSelected() {
    const clip = selectedClip();

    if (!clip) {
      showMessage("Select a clip to split.");
      return;
    }

    const time = window.IANEditorTimeline?.getCurrentTime?.();

    if (!Number.isFinite(time)) {
      showMessage("Move the playhead to a split position.");
      return;
    }

    const splitAt = time - clip.start;

    if (splitAt <= 0 || splitAt >= clip.duration) {
      showMessage("Move the playhead inside the selected clip.");
      return;
    }

    const secondPart = {
      ...clip,
      id: `${clip.id}-split-${Date.now()}`,
      start: time,
      duration: clip.duration - splitAt,
      element: undefined
    };

    clip.duration = splitAt;

    editor.clips.push(secondPart);

    window.renderTimeline?.();
    window.IANEditorHistory?.record();

    showMessage("Clip split.");
  }

  document.addEventListener("keydown", event => {
    if (isTyping(event)) return;

    const key = event.key.toLowerCase();

    if (event.code === "Space") {
      event.preventDefault();

      if (document.getElementById("pauseBtn")) {
        document.getElementById("pauseBtn").click();
      }

      if (document.getElementById("playBtn")) {
        const video = document.getElementById("videoPreview");

        if (video && video.paused) {
          document.getElementById("playBtn").click();
        } else if (video) {
          document.getElementById("pauseBtn")?.click();
        }
      }

      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelected();
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      if (key === "s") {
        event.preventDefault();
        document.getElementById("saveBtn")?.click();
      }

      if (key === "d") {
        event.preventDefault();

        const clip = selectedClip();

        if (!clip) {
          showMessage("Select a clip to duplicate.");
          return;
        }

        const copy = {
          ...clip,
          id: `${clip.id}-copy-${Date.now()}`,
          start: clip.start + clip.duration,
          element: undefined
        };

        editor.clips.push(copy);

        window.renderTimeline?.();
        window.IANEditorHistory?.record();

        showMessage("Clip duplicated.");
      }
    }

    if (key === "s" && !event.ctrlKey && !event.metaKey) {
      splitSelected();
    }

    if (key === "home") {
      window.IANEditorPlayback?.seek(0);
    }
  });

  window.IANEditorKeyboard = {
    deleteSelected,
    splitSelected,
    showMessage
  };

  console.log("IAN EDITORS keyboard shortcuts loaded.");
})();
