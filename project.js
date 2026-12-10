
(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: Load script.js before project.js.");
    return;
  }

  const saveBtn = document.getElementById("saveBtn");

  function createProjectData() {
    return {
      app: "IAN EDITORS",
      version: "1.0",
      savedAt: new Date().toISOString(),

      settings: {
        background: editor.background || null
      },

      clips: (editor.clips || []).map(clip => ({
        id: clip.id,
        type: clip.type,
        name: clip.name,
        start: clip.start || 0,
        duration: clip.duration || 0,
        trackName: clip.trackName || null,
        url: clip.url || null
      })),

      media: (editor.media || []).map(item => ({
        id: item.id,
        name: item.name,
        type: item.type,
        url: item.url || null,
        duration: item.duration || 0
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

      setTimeout(() => URL.revokeObjectURL(url), 60000);

      alert("Project information downloaded successfully.");

    } catch (error) {
      console.error("Project save failed:", error);
      alert("Could not save your project.");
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

        if (!Array.isArray(project.clips) ||
            !Array.isArray(project.media)) {
          throw new Error("The project file is incomplete.");
        }

        alert(
          "Project file recognized. Full media restoration will be added " +
          "when project media packaging is implemented."
        );

        console.log("Loaded project information:", project);

      } catch (error) {
        console.error("Project opening failed:", error);
        alert("Could not open this project: " + error.message);
      }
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

  window.IANEditorProject = {
    save: saveProject,
    open: () => openInput.click(),
    getData: createProjectData
  };
})();
