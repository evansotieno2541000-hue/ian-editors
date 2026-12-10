
(() => {
  "use strict";

  const editor = window.IANEditor;

  if (!editor) {
    console.error("IAN EDITORS: Load script.js before audio.js.");
    return;
  }

  const audioPlayers = new Map();

  let audioContext = null;
  let masterGain = null;
  let isPlaying = false;
  let playbackTimer = null;
  let lastTime = 0;

  function setupAudioContext() {
    if (audioContext) return;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio is not supported by this browser.");
    }

    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();

    masterGain.gain.value = 1;
    masterGain.connect(audioContext.destination);
  }

  function getAudioClipPlayers() {
    return editor.clips.filter(clip =>
      clip.type === "audio" && clip.url
    );
  }

  function createPlayer(clip) {
    if (audioPlayers.has(clip.id)) {
      return audioPlayers.get(clip.id);
    }

    const audio = new Audio(clip.url);

    audio.preload = "auto";
    audio.loop = false;

    const player = {
      audio,
      clip,
      muted: false,
      volume: 1,
      gain: null,
      source: null
    };

    try {
      setupAudioContext();

      player.source = audioContext.createMediaElementSource(audio);
      player.gain = audioContext.createGain();

      player.gain.gain.value = 1;

      player.source.connect(player.gain);
      player.gain.connect(masterGain);

    } catch (error) {
      console.warn("Audio processing unavailable:", error);
    }

    audioPlayers.set(clip.id, player);

    return player;
  }

  function syncAudio(time) {
    const clips = getAudioClipPlayers();
    const activeIds = new Set();

    clips.forEach(clip => {
      const start = Math.max(0, Number(clip.start) || 0);
      const duration = Math.max(0, Number(clip.duration) || 0);
      const end = start + duration;

      const active = time >= start && time < end;

      if (!active) return;

      activeIds.add(clip.id);

      const player = createPlayer(clip);
      const audio = player.audio;

      const clipTime = time - start;

      if (Math.abs(audio.currentTime - clipTime) > 0.35) {
        try {
          audio.currentTime = clipTime;
        } catch (error) {
          console.warn("Could not seek audio:", error);
        }
      }

      audio.volume = player.gain ? 1 : player.volume;
      audio.muted = player.muted;

      if (isPlaying && audio.paused) {
        audio.play().catch(error => {
          console.warn("Audio playback blocked:", error);
        });
      }
    });

    audioPlayers.forEach((player, id) => {
      if (!activeIds.has(id) && !player.audio.paused) {
        player.audio.pause();
      }
    });
  }

  function play() {
    setupAudioContext();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    isPlaying = true;

    const video = document.getElementById("videoPreview");

    const getTime = () => {
      if (video && !video.paused) {
        return video.currentTime;
      }

      return window.IANEditorTimeline?.getCurrentTime() || 0;
    };

    function tick() {
      if (!isPlaying) return;

      const time = getTime();

      if (Math.abs(time - lastTime) > 0.02) {
        syncAudio(time);
        lastTime = time;
      }

      playbackTimer = requestAnimationFrame(tick);
    }

    cancelAnimationFrame(playbackTimer);
    tick();
  }

  function pause() {
    isPlaying = false;

    cancelAnimationFrame(playbackTimer);

    audioPlayers.forEach(player => {
      player.audio.pause();
    });
  }

  function seek(time) {
    lastTime = -1;
    syncAudio(Math.max(0, time));
  }

  function setVolume(clipId, value) {
    const player = audioPlayers.get(clipId);

    if (!player) return;

    player.volume = Math.max(0, Math.min(1, value));

    if (player.gain) {
      player.gain.gain.value = player.muted ? 0 : player.volume;
    } else {
      player.audio.volume = player.volume;
    }
  }

  function mute(clipId, shouldMute = true) {
    const player = audioPlayers.get(clipId);

    if (!player) return;

    player.muted = shouldMute;

    if (player.gain) {
      player.gain.gain.value = shouldMute ? 0 : player.volume;
    } else {
      player.audio.muted = shouldMute;
    }
  }

  function setMasterVolume(value) {
    setupAudioContext();

    masterGain.gain.value = Math.max(
      0,
      Math.min(1, value)
    );
  }

  function stopAll() {
    pause();

    audioPlayers.forEach(player => {
      player.audio.currentTime = 0;
    });
  }

  window.IANEditorAudio = {
    play,
    pause,
    seek,
    stop: stopAll,
    setVolume,
    mute,
    setMasterVolume
  };

})();
