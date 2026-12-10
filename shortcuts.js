
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  function isTyping(element) {
    return element &&
      (element.isContentEditable ||
       ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName));
  }

  function playPause() {
    const video = document.getElementById("videoPreview");

    if (video && video.src) {
      if (video.paused) {
        window.IANEditorPlayback?.play?.();
        video.play().catch(() => {});
      } else {
        window.IANEditorPlayback?.pause?.();
        video.pause();
      }
    }
  }

  function seek(seconds) {
    const video = document.getElementById("videoPreview");

    if (video && video.src) {
      const target = Math.max(
        0,
        Math.min(video.duration || Infinity, video.currentTime + seconds)
      );

      video.currentTime = target;
      window.IANEditorPlayback?.seek?.(target);
    }
  }

  function saveProject() {
    document.getElementById("saveBtn")?.click();
  }

  function deleteSelected() {
    const selected = editor.selectedClip;
    if (!selected) return;

    const clip = (editor.clips || []).find(item =>
      item.id === selected || item === selected
    );

    if (!clip) return;

    if (clip.element) clip.element.remove();

    editor.clips = editor.clips.filter(item => item.id !== clip.id);
    editor.selectedClip = null;

    window.renderTimeline?.();
  }

  function toggleFullscreen() {
    const preview = document.getElementById("previewStage");
    if (!preview) return;

    if (!document.fullscreenElement) {
      preview.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  }

  document.addEventListener("keydown", event => {
    if (isTyping(event.target)) return;

    if (event.code === "Space") {
      event.preventDefault();
      playPause();
    }

    if (event.code === "ArrowLeft" && !event.ctrlKey) {
      event.preventDefault();
      seek(-5);
    }

    if (event.code === "ArrowRight" && !event.ctrlKey) {
      event.preventDefault();
      seek(5);
    }

    if (event.ctrlKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveProject();
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      deleteSelected();
    }

    if (event.key.toLowerCase() === "f" && !event.ctrlKey) {
      toggleFullscreen();
    }
  });

  window.IANEditorShortcuts = {
    playPause,
    seek,
    saveProject,
    deleteSelected,
    toggleFullscreen
  };

  console.log("IAN EDITORS shortcuts module loaded.");
})();
