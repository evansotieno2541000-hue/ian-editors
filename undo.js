
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const history = [];
  const redoHistory = [];
  const maxHistory = 50;

  function snapshot() {
    return {
      clips: (editor.clips || []).map(clip => ({
        id: clip.id,
        type: clip.type,
        name: clip.name,
        text: clip.text,
        start: clip.start,
        duration: clip.duration,
        trackName: clip.trackName
      }))
    };
  }

  function record() {
    history.push(snapshot());

    if (history.length > maxHistory) {
      history.shift();
    }

    redoHistory.length = 0;
    updateButtons();
  }

  function restore(state) {
    if (!state) return;

    // Restore timeline metadata.
    editor.clips = state.clips.map(clip => ({ ...clip }));

    // Rebuild timeline.
    window.renderTimeline?.();

    // Reconnect text items that still exist in the preview.
    editor.clips.forEach(clip => {
      if (clip.type === "text") {
        const element = document.querySelector(
          `[data-ian-clip-id="${CSS.escape(clip.id)}"]`
        );

        if (element) clip.element = element;
      }
    });

    updateButtons();
  }

  function undo() {
    if (history.length <= 1) return;

    redoHistory.push(history.pop());
    restore(history[history.length - 1]);
  }

  function redo() {
    if (!redoHistory.length) return;

    const next = redoHistory.pop();
    history.push(next);
    restore(next);
  }

  function updateButtons() {
    const undoButton = document.getElementById("undoBtn");
    const redoButton = document.getElementById("redoBtn");

    if (undoButton) undoButton.disabled = history.length <= 1;
    if (redoButton) redoButton.disabled = redoHistory.length === 0;
  }

  const undoButton = document.getElementById("undoBtn");
  const redoButton = document.getElementById("redoBtn");

  undoButton?.addEventListener("click", undo);
  redoButton?.addEventListener("click", redo);

  // Keyboard shortcuts.
  document.addEventListener("keydown", event => {
    const target = event.target;
    const typing = target &&
      (target.isContentEditable ||
       ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

    if (typing || !(event.ctrlKey || event.metaKey)) return;

    const key = event.key.toLowerCase();

    if (key === "z" && event.shiftKey) {
      event.preventDefault();
      redo();
    } else if (key === "z") {
      event.preventDefault();
      undo();
    } else if (key === "y") {
      event.preventDefault();
      redo();
    }
  });

  // Start with an initial state.
  record();

  window.IANEditorHistory = {
    record,
    undo,
    redo,
    clear() {
      history.length = 0;
      redoHistory.length = 0;
      record();
    }
  };

  console.log("IAN EDITORS undo/redo loaded.");
})();
