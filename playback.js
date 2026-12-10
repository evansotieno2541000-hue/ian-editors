
(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: Load script.js before playback.js.");
    return;
  }

  const video = document.getElementById("videoPreview");
  const playBtn = document.getElementById("playBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const playhead = document.getElementById("playhead");
  const timelineScroll = document.querySelector(".timeline-scroll");
  const timelineRuler = document.getElementById("timelineRuler");

  let playbackFrame = null;
  let isPlaying = false;

  function getPixelsPerSecond() {
    const track = document.querySelector(".track-content");

    if (!track) return 50;

    const value = parseFloat(
      getComputedStyle(track).getPropertyValue("--pixels-per-second")
    );

    return Number.isFinite(value) && value > 0 ? value : 50;
  }

  function getTimelineTime() {
    if (!playhead || !timelineScroll) return 0;

    const left = parseFloat(playhead.style.left) || 0;

    return Math.max(0, left / getPixelsPerSecond());
  }

  function formatTime(seconds) {
    const safeSeconds = Math.max(0, seconds || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remaining = Math.floor(safeSeconds % 60);
    const milliseconds = Math.floor(
      (safeSeconds % 1) * 100
    );

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remaining).padStart(2, "0") +
      "." +
      String(milliseconds).padStart(2, "0")
    );
  }

  function updateTimeDisplay(seconds) {
    const currentTime = document.getElementById("currentTime");

    if (currentTime) {
      currentTime.textContent = formatTime(seconds);
    }
  }

  function updatePlayhead(seconds) {
    if (!playhead) return;

    const left = seconds * getPixelsPerSecond();

    playhead.style.left = `${left}px`;

    updateTimeDisplay(seconds);
  }

  function seek(seconds) {
    const target = Math.max(0, seconds);

    if (video && video.duration && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(target, video.duration);
    }

    updatePlayhead(target);
  }

  function updatePlayback() {
    if (!isPlaying) return;

    const current = video ? video.currentTime : getTimelineTime();

    updatePlayhead(current);

    if (video && video.ended) {
      stopPlayback();
      return;
    }

    playbackFrame = requestAnimationFrame(updatePlayback);
  }

  async function startPlayback() {
    if (isPlaying) return;

    if (!video || !video.src) {
      alert("Upload a video before playing the preview.");
      return;
    }

    try {
      if (video.ended) {
        video.currentTime = 0;
      }

      await video.play();

      isPlaying = true;

      if (playBtn) playBtn.style.display = "none";
      if (pauseBtn) pauseBtn.style.display = "inline-flex";

      updatePlayback();

    } catch (error) {
      console.error("Playback error:", error);
      alert("Could not play this video. Check the selected media.");
    }
  }

  function stopPlayback() {
    isPlaying = false;

    if (playbackFrame !== null) {
      cancelAnimationFrame(playbackFrame);
      playbackFrame = null;
    }

    if (video) {
      video.pause();
    }

    if (playBtn) playBtn.style.display = "inline-flex";
    if (pauseBtn) pauseBtn.style.display = "none";

    if (video) {
      updatePlayhead(video.currentTime);
    }
  }

  function togglePlayback() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  if (playBtn) {
    playBtn.addEventListener("click", startPlayback);
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", stopPlayback);
  }

  if (video) {
    video.addEventListener("timeupdate", () => {
      if (!isPlaying) {
        updatePlayhead(video.currentTime);
      }
    });

    video.addEventListener("ended", stopPlayback);
  }

  if (timelineRuler) {
    timelineRuler.addEventListener("click", event => {
      const rect = timelineRuler.getBoundingClientRect();
      const clickPosition = event.clientX - rect.left;

      seek(clickPosition / getPixelsPerSecond());
    });
  }

  window.IANEditorPlayback = {
    play: startPlayback,
    pause: stopPlayback,
    toggle: togglePlayback,
    seek,
    getTime: getTimelineTime
  };

  updateTimeDisplay(0);
})();
