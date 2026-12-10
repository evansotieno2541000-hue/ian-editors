
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  const cache = new Map();

  async function getWaveform(file, samples = 180) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio is not supported.");
    }

    const context = new AudioContextClass();

    try {
      const buffer = await file.arrayBuffer();
      const decoded = await context.decodeAudioData(buffer);
      const data = decoded.getChannelData(0);
      const blockSize = Math.max(1, Math.floor(data.length / samples));
      const peaks = [];

      for (let i = 0; i < samples; i++) {
        const start = i * blockSize;
        const end = Math.min(start + blockSize, data.length);
        let peak = 0;

        for (let j = start; j < end; j++) {
          peak = Math.max(peak, Math.abs(data[j]));
        }

        peaks.push(peak);
      }

      return peaks;
    } finally {
      await context.close();
    }
  }

  function drawWaveform(canvas, peaks) {
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const barWidth = width / peaks.length;

    peaks.forEach((peak, index) => {
      const barHeight = Math.max(2, peak * height * 0.9);
      const x = index * barWidth;
      const y = (height - barHeight) / 2;

      ctx.fillStyle = "#37c994";
      ctx.fillRect(
        x,
        y,
        Math.max(1, barWidth - 1),
        barHeight
      );
    });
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
        `[data-clip-id="${clip.id}"]`
      );

      if (!clipElement) return;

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

        clipElement.style.position = "relative";
        clipElement.appendChild(canvas);
      }

      drawWaveform(canvas, peaks);
    } catch (error) {
      console.warn("Could not create waveform:", error);
    }
  }

  window.IANEditorWaveform = {
    generate: getWaveform,
    draw: drawWaveform,
    addToClip
  };

  console.log("IAN EDITORS waveform module loaded.");
})();
