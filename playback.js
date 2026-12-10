(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: Load script.js before playback.js.");
    return;
  }

  const $ = id => document.getElementById(id);

  const video = $("videoPreview");
  const playBtn = $("playBtn");
  const pauseBtn = $("pauseBtn");
  const stopBtn = $("stopBtn");
  const playhead = $("playhead");
  const timelineRuler = $("timelineRuler");

  let playbackFrame = null;
  let lastTimestamp = 0;
  let isPlaying = false;
  let currentTimelineTime = 0;

  function getPixelsPerSecond() {
    if (window.IANEditorTimeline?.getPixelsPerSecond) {
      return window.IANEditorTimeline.getPixelsPerSecond();
    }
    const track = document.querySelector(".track-content");
    if (!track) return 50;
    const raw = getComputedStyle(track).getPropertyValue("--pixels-per-second");
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 50;
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const minutes = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const hundredths = Math.floor((safe % 1) * 100);

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(secs).padStart(2, "0") +
      "." +
      String(hundredths).padStart(2, "0")
    );
  }

  function setTransportButtons(playing) {
    if (playBtn && pauseBtn) {
      playBtn.style.display = playing ? "none" : "inline-flex";
      pauseBtn.style.display = playing ? "inline-flex" : "none";
    }
  }

  function getProjectDuration() {
    const clips = Array.isArray(editor.clips) ? editor.clips : [];
    const maxClipEnd = clips.reduce(
      (max, clip) => Math.max(max, (clip.start || 0) + (clip.duration || 0)),
      0
    );
    const videoDur = video && Number.isFinite(video.duration) ? video.duration : 0;
    return Math.max(maxClipEnd, videoDur, 0);
  }

  function updatePlayheadUI(seconds) {
    currentTimelineTime = Math.max(0, seconds);

    if (playhead) {
      playhead.style.left = `${currentTimelineTime * getPixelsPerSecond()}px`;
    }

    const display = $("currentTime");
    if (display) {
      display.textContent = formatTime(currentTimelineTime);
    }
  }

  function syncMediaAt(seconds, playing) {
    const time = Math.max(0, seconds);
    const clips = Array.isArray(editor.clips) ? editor.clips : [];
    const activeVideoClip = clips.find(
      c => c.type === "video" && time >= (c.start || 0) && time < (c.start || 0) + (c.duration || 0)
    );

    if (video) {
      if (activeVideoClip && activeVideoClip.url) {
        if (video.src !== activeVideoClip.url) {
          video.src = activeVideoClip.url;
          video.style.display = "block";
        }
        const mediaTarget = (activeVideoClip.trimStart || 0) + (time - (activeVideoClip.start || 0));
        if (Math.abs(video.currentTime - mediaTarget) > 0.18 && Number.isFinite(mediaTarget)) {
          try {
            video.currentTime = Math.max(0, mediaTarget);
          } catch (_) {}
        }
        if (playing && video.paused) {
          video.play().catch(() => {});
        } else if (!playing && !video.paused) {
          video.pause();
        }
      } else if (video.src && !activeVideoClip) {
        // If no clip on timeline yet, fall back to direct preview video
        const hasAnyVideoClip = clips.some(c => c.type === "video");
        if (!hasAnyVideoClip && Number.isFinite(video.duration)) {
          if (Math.abs(video.currentTime - time) > 0.25) {
            try {
              video.currentTime = Math.min(time, video.duration);
            } catch (_) {}
          }
          if (playing && video.paused) {
            video.play().catch(() => {});
          } else if (!playing && !video.paused) {
            video.pause();
          }
        } else if (!playing && !video.paused) {
          video.pause();
        }
      }
    }

    // Toggle visibility of timed text & image elements if tagged
    clips.forEach(c => {
      if ((c.type === "text" || c.type === "image") && c.domElement) {
        const start = c.start || 0;
        const end = start + (c.duration || 0);
        c.domElement.style.display = time >= start && time <= end ? "" : "none";
      }
    });
  }

  function seek(seconds) {
    const target = Math.max(0, seconds);
    updatePlayheadUI(target);
    syncMediaAt(target, isPlaying);
  }

  function tick(now) {
    if (!isPlaying) return;

    const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
    lastTimestamp = now;

    const nextTime = currentTimelineTime + dt;
    const totalDuration = getProjectDuration();

    if (totalDuration > 0 && nextTime >= totalDuration) {
      stopPlayback(0);
      return;
    }

    updatePlayheadUI(nextTime);
    syncMediaAt(nextTime, true);

    playbackFrame = requestAnimationFrame(tick);
  }

  async function startPlayback() {
    if (isPlaying) return;

    const hasVideoSrc = Boolean(video && video.src);
    const hasClips = Array.isArray(editor.clips) && editor.clips.length > 0;

    if (!hasVideoSrc && !hasClips) {
      alert("Import media before playing the preview.");
      return;
    }

    const totalDuration = getProjectDuration();
    if (totalDuration > 0 && currentTimelineTime >= totalDuration) {
      updatePlayheadUI(0);
    }

    isPlaying = true;
    lastTimestamp = performance.now();
    setTransportButtons(true);
    syncMediaAt(currentTimelineTime, true);
    playbackFrame = requestAnimationFrame(tick);
  }

  function stopPlayback(resetToSeconds = null) {
    isPlaying = false;

    if (playbackFrame !== null) {
      cancelAnimationFrame(playbackFrame);
      playbackFrame = null;
    }

    if (video && !video.paused) {
      video.pause();
    }

    setTransportButtons(false);

    if (typeof resetToSeconds === "number") {
      updatePlayheadUI(resetToSeconds);
      syncMediaAt(resetToSeconds, false);
    } else {
      updatePlayheadUI(currentTimelineTime);
      syncMediaAt(currentTimelineTime, false);
    }
  }

  function togglePlayback() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  // Use capture phase so playback state stays in sync even if other scripts listen
  playBtn?.addEventListener("click", e => {
    e.stopImmediatePropagation();
    startPlayback();
  }, true);

  pauseBtn?.addEventListener("click", e => {
    e.stopImmediatePropagation();
    stopPlayback();
  }, true);

  stopBtn?.addEventListener("click", e => {
    e.stopImmediatePropagation();
    stopPlayback(0);
  }, true);

  if (timelineRuler) {
    timelineRuler.addEventListener("click", event => {
      const firstContent = document.querySelector(".track-content");
      const offsetLeft = firstContent
        ? Math.max(0, firstContent.getBoundingClientRect().left - timelineRuler.getBoundingClientRect().left)
        : 0;
      const rect = timelineRuler.getBoundingClientRect();
      const clickPos = Math.max(0, event.clientX - rect.left - offsetLeft);
      seek(clickPos / getPixelsPerSecond());
    });
  }

  window.IANEditorPlayback = {
    play: startPlayback,
    pause: stopPlayback,
    stop: () => stopPlayback(0),
    toggle: togglePlayback,
    seek,
    getTime: () => currentTimelineTime,
    isPlaying: () => isPlaying
  };

  setTransportButtons(false);
  updatePlayheadUI(0);
})();
