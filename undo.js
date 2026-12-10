(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});

  const history = [];
  const redoHistory = [];
  const maxHistory = 50;

  function cloneClip(clip) {
    const copy = {};
    Object.entries(clip || {}).forEach(([key, val]) => {
      if (key === "element" || key === "domElement" || key === "file") return;

      if (
        val === null ||
        typeof val === "string" ||
        typeof val === "number" ||
        typeof val === "boolean"
      ) {
        copy[key] = val;
      } else if (Array.isArray(val)) {
        copy[key] = [...val];
      } else if (val && typeof val === "object") {
        copy[key] = { ...val };
      }
    });
    return copy;
  }

  function snapshot() {
    return {
      clips: (editor.clips || []).map(cloneClip),
      selectedClipId:
        typeof editor.selectedClip === "object"
          ? editor.selectedClip?.id || null
          : editor.selectedClip || null,
      effects: editor.effects ? { ...editor.effects } : null,
      colorCorrection: editor.colorCorrection ? { ...editor.colorCorrection } : null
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

    // Preserve live references (like domElement / file) from current clips when IDs match
    const currentById = new Map((editor.clips || []).map(c => [c.id, c]));

    editor.clips = (state.clips || []).map(savedClip => {
      const existing = currentById.get(savedClip.id);
      const restored = cloneClip(savedClip);
      if (existing) {
        if (existing.url && !restored.url) restored.url = existing.url;
        if (existing.file) restored.file = existing.file;
        if (existing.domElement && existing.domElement.isConnected) {
          restored.domElement = existing.domElement;
        }
        if (existing.element && existing.element.isConnected) {
          restored.element = existing.element;
        }
      }
      return restored;
    });

    if (state.effects && window.IANEditorEffects?.set) {
      window.IANEditorEffects.set(state.effects);
    }

    if (state.colorCorrection && window.IANEditorColor?.set) {
      window.IANEditorColor.set(state.colorCorrection);
    }

    editor.selectedClip = state.selectedClipId
      ? editor.clips.find(c => c.id === state.selectedClipId) || null
      : null;

    window.renderTimeline?.();
    window.IANEditorWaveform?.refreshAll?.();

    editor.clips.forEach(clip => {
      if (clip.type === "text" && !clip.element) {
        const element = document.querySelector(
          `[data-clip-id="${CSS.escape(String(clip.id))}"]`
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

  document.addEventListener("keydown", event => {
    const target = event.target;
    const typing =
      target &&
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
