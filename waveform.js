(() => {
  "use strict";

  const editor = window.IANEditor || (window.IANEditor = {});
  const cache = new Map();

  // Cap raw byte read at 64 MB for waveform peak sampling so huge files do not exhaust RAM
  const MAX_WAVEFORM_BYTES = 64 * 1024 * 1024;

  let sharedAudioContext = null;

  function getSharedAudioContext() {
    if (sharedAudioContext && sharedAudioContext.state !== "closed") {
      return sharedAudioContext;
    }

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio is not supported.");
    }

    sharedAudioContext = new AudioContextClass();
    return sharedAudioContext;
  }

  async function getWaveform(file, samples = 240) {
    if (!file || typeof file.arrayBuffer !== "function") {
      throw new Error("Invalid media file for waveform generation.");
    }

    const context = getSharedAudioContext();
    const safeSamples = Math.max(16, Math.min(2000, Number(samples) || 240));
    const sliceEnd = file.size > MAX_WAVEFORM_BYTES ? MAX_WAVEFORM_BYTES : file.size;
    const targetSlice = sliceEnd < file.size ? file.slice(0, sliceEnd) : file;

    const buffer = await targetSlice.arrayBuffer();
    const decoded = await context.decodeAudioData(buffer.slice(0));
    const channelCount = decoded.numberOfChannels || 1;
    const length = decoded.length || 0;

    if (!length) {
      return new Array(safeSamples).fill(0);
    }

    // Mix down up to 2 channels so stereo peaks are accurate
    const ch0 = decoded.getChannelData(0);
    const ch1 = channelCount > 1 ? decoded.getChannelData(1) : null;
    const blockSize = Math.max(1, Math.floor(length / safeSamples));
    const peaks = [];

    for (let i = 0; i < safeSamples; i++) {
      const start = i * blockSize;
      if (start >= length) {
        peaks.push(0);
        continue;
      }

      const end = Math.min(start + blockSize, length);
      let peak = 0;

      for (let j = start; j < end; j++) {
        const s0 = Math.abs(ch0[j] || 0);
        const s1 = ch1 ? Math.abs(ch1[j] || 0) : s0;
        const mag = Math.max(s0, s1);
        if (mag > peak) peak = mag;
      }

      peaks.push(peak);
    }

    return peaks;
  }

  function slicePeaksForClip(peaks, clip) {
    if (!Array.isArray(peaks) || peaks.length === 0) return [];
    if (!clip) return peaks;

    const sourceDuration = Number(clip.sourceDuration || clip.originalDuration) || 0;
    const trimStart = Math.max(0, Number(clip.trimStart) || 0);
    const clipDuration = Number(clip.duration) || 0;

    if (sourceDuration <= 0 || clipDuration <= 0) {
      return peaks;
    }

    const startRatio = Math.max(0, Math.min(1, trimStart / sourceDuration));
    const endRatio = Math.max(startRatio, Math.min(1, (trimStart + clipDuration) / sourceDuration));

    const startIdx = Math.floor(startRatio * peaks.length);
    const endIdx = Math.max(startIdx + 1, Math.ceil(endRatio * peaks.length));

    return peaks.slice(startIdx, endIdx);
  }

  function drawWaveform(canvas, peaks, color = "#37c994") {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    if (!Array.isArray(peaks) || peaks.length === 0) return;

    const barWidth = width / peaks.length;

    peaks.forEach((peak, index) => {
      const clampedPeak = Math.max(0, Math.min(1, Number(peak) || 0));
      const barHeight = Math.max(2, clampedPeak * height * 0.9);
      const x = index * barWidth;
      const y = (height - barHeight) / 2;

      ctx.fillStyle = color;
      ctx.fillRect(
        x,
        y,
        Math.max(1, barWidth - 1),
        barHeight
      );
    });
  }

  function attachWaveformCanvas(clipElement, peaks, color = "#37c994") {
    if (!clipElement || !Array.isArray(peaks) || peaks.length === 0) return;

    let canvas = clipElement.querySelector(".ian-waveform");

    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "ian-waveform";
      canvas.width = 360;
      canvas.height = 44;

      canvas.style.cssText = `
        position:absolute;
        left:4px;
        right:4px;
        bottom:3px;
        width:calc(100% - 8px);
        height:44px;
        pointer-events:none;
        opacity:.85;
      `;

      const computedPos = getComputedStyle(clipElement).position;
      if (computedPos === "static") {
        clipElement.style.position = "relative";
      }

      clipElement.appendChild(canvas);
    }

    drawWaveform(canvas, peaks, color);
  }

  async function addToClip(clip, file) {
    if (!clip || !file) return;

    const cacheKey = `${file.name}-${file.size}-${file.lastModified}`;

    try {
      let peaks = cache.get(cacheKey);

      if (!peaks) {
        peaks = await getWaveform(file);
        cache.set(cacheKey, peaks);
      }

      clip.waveform = peaks;

      const clipElement = document.querySelector(
        `[data-clip-id="${CSS.escape(String(clip.id))}"]`
      );

      if (!clipElement) return;

      const visiblePeaks = slicePeaksForClip(peaks, clip);
      attachWaveformCanvas(clipElement, visiblePeaks);
    } catch (error) {
      console.warn("Could not create waveform:", error);
    }
  }

  function refreshAll() {
    const clips = Array.isArray(editor.clips) ? editor.clips : [];

    clips.forEach(clip => {
      if (!Array.isArray(clip.waveform) || clip.waveform.length === 0) return;

      const clipElement = document.querySelector(
        `[data-clip-id="${CSS.escape(String(clip.id))}"]`
      );

      if (!clipElement) return;

      const visiblePeaks = slicePeaksForClip(clip.waveform, clip);
      attachWaveformCanvas(clipElement, visiblePeaks);
    });
  }

  window.IANEditorWaveform = {
    generate: getWaveform,
    draw: drawWaveform,
    addToClip,
    refreshAll
  };

  console.log("IAN EDITORS waveform module loaded.");
})();
