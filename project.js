(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: Load script.js before project.js.");
    return;
  }

  const $ = id => document.getElementById(id);
  const saveBtn = $("saveBtn");
  const openBtn = $("openBtn") || $("loadProjectBtn");

  function cleanUrlForSave(url) {
    if (!url || typeof url !== "string") return null;
    return url.startsWith("blob:") ? null : url;
  }

  function createProjectData() {
    const bg = editor.background || null;
    const cleanBg = bg
      ? {
          id: bg.id || null,
          name: bg.name || null,
          type: bg.type || "background",
          url: cleanUrlForSave(bg.url)
        }
      : null;

    return {
      app: "IAN EDITORS",
      version: "1.1",
      savedAt: new Date().toISOString(),

      settings: {
        background: cleanBg,
        effects: editor.effects ? { ...editor.effects } : null
      },

      clips: (editor.clips || []).map(clip => ({
        id: clip.id,
        mediaId: clip.mediaId || null,
        type: clip.type,
        name: clip.name,
        text: clip.text || null,
        start: Number(clip.start) || 0,
        duration: Number(clip.duration) || 0,
        trimStart: Number(clip.trimStart) || 0,
        sourceDuration: Number(clip.sourceDuration) || 0,
        playbackRate: Number(clip.playbackRate) || 1,
        volume: Number.isFinite(clip.volume) ? clip.volume : 1,
        muted: Boolean(clip.muted),
        trackName: clip.trackName || null,
        crop: clip.crop ? { ...clip.crop } : null,
        url: cleanUrlForSave(clip.url)
      })),

      media: (editor.media || []).map(item => ({
        id: item.id,
        name: item.name,
        type: item.type,
        duration: Number(item.duration) || 0,
        url: cleanUrlForSave(item.url)
      }))
    };
  }

  function saveProject() {
    try {
      const project = createProjectData();
      const blob = new Blob(
        [JSON.stringify(project, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `IAN-EDITORS-PROJECT-${Date.now()}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 10000);
      alert("Project saved successfully.");
    } catch (error) {
      console.error("Project save failed:", error);
      alert("Could not save your project.");
    }
  }

  function applyLoadedProject(project) {
    const existingMedia = Array.isArray(editor.media) ? editor.media : [];
    const byId = new Map();
    const byName = new Map();

    existingMedia.forEach(m => {
      if (m.id) byId.set(m.id, m);
      if (m.name) byName.set(m.name, m);
    });

    // Merge incoming media items while keeping live object URLs from matching files already loaded
    const mergedMedia = project.media.map(item => {
      const match =
        (item.id && byId.get(item.id)) ||
        (item.name && byName.get(item.name)) ||
        null;

      const resolvedUrl = match?.url || item.url || null;

      return {
        id: item.id || match?.id || ("media_" + Math.random().toString(36).slice(2, 9)),
        name: item.name || match?.name || "Media",
        type: item.type || match?.type || "unknown",
        duration: Number(item.duration) || Number(match?.duration) || 0,
        file: match?.file || null,
        url: resolvedUrl
      };
    });

    // Keep any media already loaded in the session that wasn't listed in the project
    existingMedia.forEach(m => {
      const alreadyIncluded = mergedMedia.some(
        item => (item.id && item.id === m.id) || (item.name && item.name === m.name)
      );
      if (!alreadyIncluded) {
        mergedMedia.push(m);
      }
    });

    const urlByMediaId = new Map();
    const urlByName = new Map();
    mergedMedia.forEach(m => {
      if (m.url) {
        if (m.id) urlByMediaId.set(m.id, m.url);
        if (m.name) urlByName.set(m.name, m.url);
      }
    });

    const restoredClips = project.clips.map(clip => {
      const matchedUrl =
        (clip.mediaId && urlByMediaId.get(clip.mediaId)) ||
        (clip.name && urlByName.get(clip.name)) ||
        clip.url ||
        null;

      return {
        ...clip,
        start: Math.max(0, Number(clip.start) || 0),
        duration: Math.max(0.1, Number(clip.duration) || 1),
        trimStart: Math.max(0, Number(clip.trimStart) || 0),
        playbackRate: Number(clip.playbackRate) > 0 ? Number(clip.playbackRate) : 1,
        volume: Number.isFinite(clip.volume) ? Number(clip.volume) : 1,
        muted: Boolean(clip.muted),
        url: matchedUrl
      };
    });

    editor.media = mergedMedia;
    editor.clips = restoredClips;
    editor.selectedClip = null;

    const bgSetting = project.settings?.background;
    const bgPreview = $("backgroundPreview");
    if (bgSetting && bgSetting.url && bgPreview) {
      editor.background = { ...bgSetting };
      bgPreview.src = bgSetting.url;
      bgPreview.style.display = "block";
    } else if (!bgSetting && bgPreview) {
      editor.background = null;
      bgPreview.removeAttribute("src");
      bgPreview.style.display = "none";
    }

    if (project.settings?.effects && window.IANEditorEffects?.set) {
      window.IANEditorEffects.set(project.settings.effects);
    }

    window.renderTimeline?.();
    window.IANEditorWaveform?.refreshAll?.();

    const missingMediaCount = restoredClips.filter(
      c => (c.type === "video" || c.type === "audio" || c.type === "image") && !c.url
    ).length;

    if (missingMediaCount > 0) {
      alert(
        `Project loaded! ${missingMediaCount} clip(s) need their source media file re-imported to play or export.`
      );
    } else {
      alert("Project loaded successfully.");
    }
  }

  function openProjectFile(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const project = JSON.parse(reader.result);

        if (project.app !== "IAN EDITORS") {
          throw new Error("This is not an IAN EDITORS project.");
        }

        if (!Array.isArray(project.clips) || !Array.isArray(project.media)) {
          throw new Error("The project file is incomplete.");
        }

        applyLoadedProject(project);
      } catch (error) {
        console.error("Project opening failed:", error);
        alert("Could not open this project: " + error.message);
      }
    };

    reader.onerror = () => {
      alert("Could not read the selected project file.");
    };

    reader.readAsText(file);
  }

  const openInput = document.createElement("input");
  openInput.type = "file";
  openInput.accept = ".json,application/json";
  openInput.style.display = "none";

  document.body.appendChild(openInput);

  openInput.addEventListener("change", () => {
    const file = openInput.files?.[0];
    if (file) openProjectFile(file);
    openInput.value = "";
  });

  if (saveBtn) {
    saveBtn.addEventListener("click", saveProject);
  }

  if (openBtn) {
    openBtn.addEventListener("click", () => openInput.click());
  }

  window.IANEditorProject = {
    save: saveProject,
    open: () => openInput.click(),
    loadData: applyLoadedProject,
    getData: createProjectData
  };
})();
