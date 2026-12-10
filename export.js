
(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: script.js must load before export.js.");
    return;
  }

  const exportBtn = document.getElementById("startExportBtn");
  const exportModal = document.getElementById("exportModal");
  const exportProgress = document.getElementById("exportProgress");
  const exportStatus = document.getElementById("exportStatus");
  const resolutionSelect = document.getElementById("exportResolution");
  const formatSelect = document.getElementById("exportFormat");
  const qualitySelect = document.getElementById("exportQuality");

  const video = document.getElementById("videoPreview");
  const stage = document.getElementById("previewStage");
  const background = document.getElementById("backgroundPreview");
  const overlayLayer = document.getElementById("overlayLayer");
  const captionLayer = document.getElementById("captionLayer");

  let recorder = null;
  let animationFrame = null;
  let recordingStream = null;
  let canvasStream = null;
  let isExporting = false;

  function setStatus(message) {
    if (exportStatus) {
      exportStatus.textContent = message;
    }
  }

  function setProgress(value) {
    if (exportProgress) {
      exportProgress.value = Math.max(0, Math.min(100, value));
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
      MediaRecorder.isTypeSupported(type)
    ) || "";
  }

  function getBitrate() {
    const quality = qualitySelect?.value || "high";

    const bitrates = {
      low: 2500000,
      medium: 5000000,
      high: 10000000
    };

    return bitrates[quality] || bitrates.high;
  }

  function drawCover(ctx, image, width, height) {
    if (!image || !image.complete || !image.naturalWidth) return;

    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight
    );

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

    const scale = Math.min(
      width / image.videoWidth,
      height / image.videoHeight
    );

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

    // Draw picture overlays.
    if (overlayLayer) {
      const images = overlayLayer.querySelectorAll("img");

      images.forEach(img => {
        if (!img.complete || !img.naturalWidth) return;

        const rect = img.getBoundingClientRect();

        const x = (rect.left - stageRect.left) * scaleX;
        const y = (rect.top - stageRect.top) * scaleY;
        const width = rect.width * scaleX;
        const height = rect.height * scaleY;

        ctx.drawImage(img, x, y, width, height);
      });
    }

    // Draw captions.
    if (captionLayer) {
      const captions = captionLayer.querySelectorAll("*");

      captions.forEach(element => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const text = element.textContent.trim();

        if (!text || style.display === "none") return;

        const x = (rect.left - stageRect.left) * scaleX;
        const y = (rect.top - stageRect.top) * scaleY;

        const fontSize = Math.max(
          12,
          parseFloat(style.fontSize) * scaleY
        );

        ctx.save();

        ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
        ctx.fillStyle = style.color || "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (style.textShadow && style.textShadow !== "none") {
          ctx.shadowColor = "rgba(0,0,0,0.8)";
          ctx.shadowBlur = 8;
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

    // Draw custom background.
    if (background && background.style.display !== "none") {
      drawCover(ctx, background, canvas.width, canvas.height);
    }

    // Draw the main video.
    if (video && video.readyState >= 2) {
      drawContain(ctx, video, canvas.width, canvas.height);
    }

    // Draw overlays and captions above the video.
    drawOverlays(ctx, canvas);
  }

  function stopDrawing() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  }

  function drawLoop(ctx, canvas) {
    if (!isExporting) return;

    drawFrame(ctx, canvas);
    animationFrame = requestAnimationFrame(() =>
      drawLoop(ctx, canvas)
    );
  }

  function cleanup() {
    stopDrawing();

    if (recordingStream) {
      recordingStream.getTracks().forEach(track => track.stop());
      recordingStream = null;
    }

    if (canvasStream) {
      canvasStream.getTracks().forEach(track => track.stop());
      canvasStream = null;
    }

    if (video) {
      video.onended = null;
    }

    recorder = null;
    isExporting = false;
  }

  function downloadVideo(blob, mimeType) {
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

  function finishExport() {
    if (!recorder || recorder.state === "inactive") return;

    setStatus("Finishing your video...");
    recorder.stop();
  }

  async function startExport() {
    if (isExporting) return;

    if (!video || !video.src) {
      alert("Please upload and select a video before exporting.");
      return;
    }

    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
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
      isExporting = true;
      setProgress(0);
      setStatus("Preparing your video...");

      // Start the video from the beginning.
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

      // Capture the canvas as a video stream.
      canvasStream = canvas.captureStream(30);

      // Include the main video's audio when the browser supports it.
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
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = event => {
        console.error("Export error:", event.error);
        setStatus("Export failed.");
        cleanup();
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });

        if (!blob.size) {
          setStatus("No video data was recorded.");
          cleanup();
          return;
        }

        downloadVideo(blob, mimeType);
        setProgress(100);
        setStatus("Export complete! Your video has been downloaded.");

        cleanup();
      };

      drawFrame(ctx, canvas);
      drawLoop(ctx, canvas);

      recorder.start(1000);

      video.onended = finishExport;

      await video.play();

      setStatus("Exporting your video...");

      const updateProgress = () => {
        if (!isExporting) return;

        if (video.duration && Number.isFinite(video.duration)) {
          const progress = (video.currentTime / video.duration) * 100;
          setProgress(progress);
        }

        if (!video.paused && !video.ended) {
          requestAnimationFrame(updateProgress);
        }
      };

      updateProgress();

    } catch (error) {
      console.error("Export failed:", error);

      setStatus("Export failed. Check browser permissions and try again.");
      cleanup();

      alert("Export failed: " + error.message);
    }
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", startExport);
  }

  window.IANEditorExport = {
    start: startExport,
    stop: finishExport
  };
})();
