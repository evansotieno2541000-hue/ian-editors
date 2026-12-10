
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});

  const panel = document.createElement("section");
  panel.id = "ianProjectBackup";
  panel.style.cssText = `
    padding:12px;
    margin:12px 0;
    background:#202020;
    border-radius:8px;
    color:white;
  `;

  panel.innerHTML = `
    <h3>Project Backup</h3>
    <p style="font-size:12px;color:#aaa">
      Save a backup containing your project information and available media.
    </p>
    <button id="ianBackupExport" type="button">Download Backup</button>
    <button id="ianBackupImport" type="button">Restore Backup</button>
    <input id="ianBackupFile" type="file"
      accept=".json,application/json" hidden>
    <p id="ianBackupStatus" style="font-size:12px"></p>
  `;

  const panelTarget = document.querySelector(".right-panel");
  if (panelTarget) panelTarget.appendChild(panel);

  const status = message => {
    document.getElementById("ianBackupStatus").textContent = message;
  };

  function downloadJSON(data) {
    const blob = new Blob(
      [JSON.stringify(data, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ian-editors-backup.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportBackup() {
    status("Preparing backup...");

    try {
      const media = [];

      for (const item of editor.media || []) {
        const saved = {
          name: item.name || "Media",
          type: item.type || "unknown",
          data: null
        };

        const source = item.url || item.src || item.objectURL;

        if (source && source.startsWith("blob:")) {
          try {
            const response = await fetch(source);
            const blob = await response.blob();

            saved.data = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
          } catch (error) {
            console.warn("Could not include media:", item.name, error);
          }
        }

        media.push(saved);
      }

      const backup = {
        app: "IAN EDITORS",
        version: 1,
        createdAt: new Date().toISOString(),
        clips: editor.clips || [],
        markers: editor.markers || [],
        subtitles: editor.subtitles || [],
        media
      };

      downloadJSON(backup);
      status("Backup downloaded.");
    } catch (error) {
      console.error(error);
      status("Backup failed. Check the browser console.");
    }
  }

  function dataURLToBlob(dataURL) {
    const parts = dataURL.split(",");
    const mime = parts[0].match(/:(.*?);/)?.[1] || "application/octet-stream";
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return new Blob([bytes], { type: mime });
  }

  async function restoreBackup(file) {
    if (!file) return;

    if (!confirm("Restore this backup? Current project data will be replaced.")) {
      return;
    }

    status("Reading backup...");

    try {
      const backup = JSON.parse(await file.text());

      if (
        backup.app !== "IAN EDITORS" ||
        !Array.isArray(backup.clips) ||
        !Array.isArray(backup.media)
      ) {
        throw new Error("This is not a valid IAN EDITORS backup.");
      }

      const restoredMedia = [];

      for (const item of backup.media) {
        const restored = {
          name: item.name,
          type: item.type
        };

        if (item.data && item.data.startsWith("data:")) {
          const blob = dataURLToBlob(item.data);
          const url = URL.createObjectURL(blob);

          restored.url = url;
          restored.src = url;
          restored.objectURL = url;
          restored.file = new File(
            [blob],
            item.name || "restored-media",
            { type: blob.type }
          );
        }

        restoredMedia.push(restored);
      }

      // Release old preview URLs where possible.
      (editor.objectUrls || []).forEach(url => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      });

      editor.media = restoredMedia;
      editor.clips = backup.clips;
      editor.markers = backup.markers || [];
      editor.subtitles = backup.subtitles || [];
      editor.objectUrls = restoredMedia
        .map(item => item.url)
        .filter(Boolean);

      window.renderTimeline?.();
      window.IANEditorMedia?.render?.();
      window.IANEditorMarkers?.render?.();
      window.IANEditorSubtitles?.render?.();

      status("Backup restored. Check your timeline and media library.");
    } catch (error) {
      console.error(error);
      status("Restore failed: " + error.message);
    }
  }

  document.getElementById("ianBackupExport")
    .addEventListener("click", exportBackup);

  document.getElementById("ianBackupImport")
    .addEventListener("click", () => {
      document.getElementById("ianBackupFile").click();
    });

  document.getElementById("ianBackupFile")
    .addEventListener("change", event => {
      restoreBackup(event.target.files[0]);
      event.target.value = "";
    });

  window.IANEditorBackup = {
    export: exportBackup,
    restore: restoreBackup
  };

  console.log("IAN EDITORS project backup module loaded.");
})();
