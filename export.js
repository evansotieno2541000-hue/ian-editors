(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: script.js must load before export.js.");
    return;
  }

  const $ = id => document.getElementById(id);

  const headerExportBtn = $("exportBtn");
  const startExportBtn = $("startExportBtn");
  const cancelExportBtn = $("cancelExportBtn");
  const exportModal = $("exportModal");
  const exportProgress = $("exportProgress");
  const exportStatus = $("exportStatus");
  const resolutionSelect = $("exportResolution");
  const formatSelect = $("exportFormat");
  const qualitySelect = $("exportQuality");

  const video = $("videoPreview");
  const stage = $("previewStage");
  const background = $("backgroundPreview");
  const overlayLayer = $("overlayLayer");
  const captionLayer = $("captionLayer");

  let recorder = null;
  let animationFrame = null;
  let progressFrame = null;
  let recordingStream = null;
  let canvasStream = null;
  let writableDiskStream = null;
  let isExporting = false;
  let diskWriteQueue = Promise.resolve();

  function setStatus(message) {
    if (exportStatus) {
      exportStatus.textContent = message;
    }
  }

  function setProgress(value) {
    if (exportProgress) {
      exportProgress.value = Math.max(0, Math.min(100, Number(value) || 0));
    }
  }

  function openModalIfPresent() {
    if (exportModal) {
      exportModal.style.display = "flex";
    }
  }

  function getResolution() {
    const value = resolutionSelect?.value || "1080p";
    const sizes = {
      "720p": [1280, 720],
      "1080p": [1920, 1080],
      "1440p": [2560, 1440],
      "2160p": [3840, 2160]
    };
    return sizes[value] || sizes["1080p"];
  }

  function getMimeType() {
    const requested = formatSelect?.value || "webm";
    const types = requested === "mp4"
      ? [
          "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
          "video/mp4"
        ]
      : [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm"
        ];

    return types.find(type =>
      typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)
    ) || "";
  }

  function getBitrate() {
    const quality = qualitySelect?.value || "high";
    const bitrates = {
      low: 2500000,
      medium: 6000000,
      high: 12000000
    };
    return bitrates[quality] || bitrates.high;
  }

  function drawCover(ctx, image, width, height) {
    if (!image || !image.complete || !image.naturalWidth) return;

    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;

    ctx.drawImage(
      image,
      (width - drawWidth) / 2,
      (height - drawHeight) / 2,
      drawWidth,
      drawHeight
    );
  }

  function drawContain(ctx, image, width, height) {
    if (!image || !image.videoWidth) return;

    const scale = Math.min(width / image.videoWidth, height / image.videoHeight);
    const drawWidth = image.videoWidth * scale;
    const drawHeight = image.videoHeight * scale;

    ctx.drawImage(
      image,
      (width - drawWidth) / 2,
      (height - drawHeight) / 2,
      drawWidth,
      drawHeight
    );
  }

  function drawOverlays(ctx, canvas) {
    if (!stage) return;

    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    const scaleX = canvas.width / stageRect.width;
    const scaleY = canvas.height / stageRect.height;

    if (overlayLayer) {
      overlayLayer.querySelectorAll("img").forEach(img => {
        const style = getComputedStyle(img);
        if (style.display === "none" || !img.complete || !img.naturalWidth) return;

        const rect = img.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        ctx.drawImage(
          img,
          (rect.left - stageRect.left) * scaleX,
          (rect.top - stageRect.top) * scaleY,
          rect.width * scaleX,
          rect.height * scaleY
        );
      });
    }

    if (captionLayer) {
      Array.from(captionLayer.children).forEach(element => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const text = (element.textContent || "").trim();

        if (!text || style.display === "none" || !rect.width || !rect.height) return;

        const x = (rect.left - stageRect.left) * scaleX;
        const y = (rect.top - stageRect.top) * scaleY;
        const fontSize = Math.max(12, parseFloat(style.fontSize) * scaleY);

        ctx.save();
        ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
        ctx.fillStyle = style.color || "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (style.textShadow && style.textShadow !== "none") {
          ctx.shadowColor = "rgba(0,0,0,0.85)";
          ctx.shadowBlur = 8 * scaleY;
        }

        ctx.fillText(
          text,
          x + (rect.width * scaleX) / 2,
          y + (rect.height * scaleY) / 2,
          rect.width * scaleX
        );
        ctx.restore();
      });
    }
  }

  function drawFrame(ctx, canvas) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (background && background.style.display !== "none") {
      drawCover(ctx, background, canvas.width, canvas.height);
    }

    if (video && video.readyState >= 2 && video.style.display !== "none") {
      drawContain(ctx, video, canvas.width, canvas.height);
    }

    drawOverlays(ctx, canvas);
  }

  function stopLoops() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    if (progressFrame !== null) {
      cancelAnimationFrame(progressFrame);
      progressFrame = null;
    }
  }

  function drawLoop(ctx, canvas) {
    if (!isExporting) return;
    drawFrame(ctx, canvas);
    animationFrame = requestAnimationFrame(() => drawLoop(ctx, canvas));
  }

  async function cleanup() {
    stopLoops();

    if (recordingStream) {
      recordingStream.getTracks().forEach(track => track.stop());
      recordingStream = null;
    }

    if (canvasStream) {
      canvasStream.getTracks().forEach(track => track.stop());
      canvasStream = null;
    }

    try {
      await diskWriteQueue;
      if (writableDiskStream) {
        await writableDiskStream.close();
        writableDiskStream = null;
      }
    } catch (_) {
      writableDiskStream = null;
    }

    if (video) {
      video.onended = null;
    }

    recorder = null;
    isExporting = false;
  }

  function downloadVideoBlob(blob, mimeType) {
    const extension = mimeType.includes("mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `IAN-EDITORS-${Date.now()}.${extension}`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function tryOpenDiskWriter(mimeType) {
    if (typeof window.showSaveFilePicker !== "function") return null;

    const isMp4 = mimeType.includes("mp4");
    const ext = isMp4 ? "mp4" : "webm";

    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: `IAN-EDITORS-${Date.now()}.${ext}`,
        types: [{
          description: isMp4 ? "MP4 Video" : "WebM Video",
          accept: { [mimeType.split(";")[0]]: [`.${ext}`] }
        }]
      });
      return await handle.createWritable();
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw err;
      }
      return null;
    }
  }

  function finishExport() {
    if (!recorder || recorder.state === "inactive") return;
    setStatus("Finishing your video...");
    try {
      recorder.stop();
    } catch (_) {}
  }

  async function cancelExport() {
    if (!isExporting) return;
    setStatus("Export cancelled.");
    if (video && !video.paused) {
      video.pause();
    }
    try {
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }
    } catch (_) {}
    await cleanup();
  }

  async function startExport() {
    if (isExporting) return;

    if (!video || !video.src) {
      alert("Please upload and select a video before exporting.");
      return;
    }

    if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
      alert("Your browser does not support video exporting. Try Chrome or Edge.");
      return;
    }

    if (!stage) {
      alert("The video preview area could not be found.");
      return;
    }

    const mimeType = getMimeType();
    if (!mimeType) {
      alert("This browser does not support the selected export format.");
      return;
    }

    const [width, height] = getResolution();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      alert("Could not create the export canvas.");
      return;
    }

    try {
      openModalIfPresent();
      isExporting = true;
      setProgress(0);
      setStatus("Choose save destination or prepare export...");

      writableDiskStream = await tryOpenDiskWriter(mimeType);
      diskWriteQueue = Promise.resolve();

      setStatus("Preparing your video...");
      video.pause();

      try {
        video.currentTime = 0;
      } catch (error) {
        console.warn("Could not reset video position:", error);
      }

      await new Promise(resolve => {
        if (video.readyState >= 2) {
          resolve();
        } else {
          video.addEventListener("loadeddata", resolve, { once: true });
        }
      });

      canvasStream = canvas.captureStream(30);

      if (video.captureStream) {
        recordingStream = video.captureStream();
      } else if (video.mozCaptureStream) {
        recordingStream = video.mozCaptureStream();
      }

      if (recordingStream) {
        recordingStream.getAudioTracks().forEach(track => {
          canvasStream.addTrack(track);
        });
      }

      recorder = new MediaRecorder(canvasStream, {
        mimeType,
        videoBitsPerSecond: getBitrate()
      });

      const chunks = [];

      recorder.ondataavailable = event => {
        if (!event.data || event.data.size <= 0) return;

        if (writableDiskStream) {
          const data = event.data;
          diskWriteQueue = diskWriteQueue.then(() => writableDiskStream.write(data));
        } else {
          chunks.push(event.data);
        }
      };

      recorder.onerror = async event => {
        console.error("Export error:", event.error);
        setStatus("Export failed.");
        await cleanup();
      };

      recorder.onstop = async () => {
        if (writableDiskStream) {
          await cleanup();
          setProgress(100);
          setStatus("Export complete! Saved directly to disk.");
          return;
        }

        const blob = new Blob(chunks, { type: mimeType });
        await cleanup();

        if (!blob.size) {
          setStatus("No video data was recorded.");
          return;
        }

        downloadVideoBlob(blob, mimeType);
        setProgress(100);
        setStatus("Export complete! Your video has been downloaded.");
      };

      drawFrame(ctx, canvas);
      drawLoop(ctx, canvas);

      recorder.start(1000);
      video.onended = finishExport;

      await video.play();
      setStatus("Exporting your video...");

      const updateProgress = () => {
        if (!isExporting) return;

        if (video.duration && Number.isFinite(video.duration) && video.duration > 0) {
          setProgress((video.currentTime / video.duration) * 100);
        }

        progressFrame = requestAnimationFrame(updateProgress);
      };

      updateProgress();
    } catch (error) {
      await cleanup();

      if (error && error.name === "AbortError") {
        setStatus("Export cancelled.");
        return;
      }

      console.error("Export failed:", error);
      setStatus("Export failed. Check browser permissions and try again.");
      alert("Export failed: " + error.message);
    }
  }

  startExportBtn?.addEventListener("click", startExport);
  headerExportBtn?.addEventListener("click", () => {
    if (exportModal) {
      openModalIfPresent();
    } else {
      startExport();
    }
  });
  cancelExportBtn?.addEventListener("click", cancelExport);

  window.IANEditorExport = {
    start: startExport,
    stop: finishExport,
    cancel: cancelExport
  };
})();
