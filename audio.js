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
  let lastTime = -1;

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

  function getAudioClips() {
    return (Array.isArray(editor.clips) ? editor.clips : []).filter(
      clip => clip.type === "audio" && clip.url
    );
  }

  function pruneDeletedClips() {
    const validIds = new Set(getAudioClips().map(c => c.id));
    audioPlayers.forEach((player, id) => {
      if (!validIds.has(id)) {
        try {
          player.audio.pause();
          player.audio.src = "";
        } catch (_) {}
        audioPlayers.delete(id);
      }
    });
  }

  function createPlayer(clip) {
    if (audioPlayers.has(clip.id)) {
      const existing = audioPlayers.get(clip.id);
      existing.clip = clip;
      if (existing.audio.src !== clip.url) {
        existing.audio.src = clip.url;
      }
      return existing;
    }

    const audio = new Audio(clip.url);
    audio.preload = "auto";
    audio.loop = false;

    const initialVol = Number.isFinite(clip.volume) ? clip.volume : 1;
    const player = {
      audio,
      clip,
      muted: Boolean(clip.muted),
      volume: Math.max(0, Math.min(2, initialVol)),
      gain: null,
      source: null
    };

    try {
      setupAudioContext();
      player.source = audioContext.createMediaElementSource(audio);
      player.gain = audioContext.createGain();
      player.gain.gain.value = player.muted ? 0 : player.volume;
      player.source.connect(player.gain);
      player.gain.connect(masterGain);
    } catch (error) {
      console.warn("Web Audio graph unavailable, using HTMLAudioElement gain:", error);
      audio.volume = Math.min(1, player.volume);
      audio.muted = player.muted;
    }

    audioPlayers.set(clip.id, player);
    return player;
  }

  function isClipEffectivelyMuted(clip, player) {
    if (player.muted || clip.muted) return true;
    const trackEl = clip.trackName ? document.getElementById(clip.trackName) : null;
    if (trackEl && trackEl.dataset.muted === "true") return true;
    return false;
  }

  function syncAudio(time, playing = isPlaying) {
    pruneDeletedClips();

    const safeTime = Math.max(0, Number.isFinite(time) ? time : 0);
    const clips = getAudioClips();
    const activeIds = new Set();

    clips.forEach(clip => {
      const start = Math.max(0, Number(clip.start) || 0);
      const duration = Math.max(0, Number(clip.duration) || 0);
      const trimStart = Math.max(0, Number(clip.trimStart) || 0);
      const rate = Number.isFinite(clip.playbackRate) && clip.playbackRate > 0 ? clip.playbackRate : 1;
      const end = start + duration;

      const active = safeTime >= start && safeTime < end;
      if (!active) return;

      activeIds.add(clip.id);

      const player = createPlayer(clip);
      const audio = player.audio;
      const effectiveMuted = isClipEffectivelyMuted(clip, player);

      const clipTime = trimStart + (safeTime - start) * rate;

      if (Math.abs(audio.currentTime - clipTime) > 0.25 && Number.isFinite(clipTime)) {
        try {
          audio.currentTime = clipTime;
        } catch (error) {
          console.warn("Could not seek audio:", error);
        }
      }

      if (audio.playbackRate !== rate) {
        audio.playbackRate = rate;
      }

      if (player.gain) {
        player.gain.gain.value = effectiveMuted ? 0 : player.volume;
      } else {
        audio.muted = effectiveMuted;
        audio.volume = Math.max(0, Math.min(1, player.volume));
      }

      if (playing && audio.paused) {
        audio.play().catch(error => {
          console.warn("Audio playback blocked:", error);
        });
      } else if (!playing && !audio.paused) {
        audio.pause();
      }
    });

    audioPlayers.forEach((player, id) => {
      if (!activeIds.has(id) && !player.audio.paused) {
        player.audio.pause();
      }
    });
  }

  function getMasterClockTime() {
    if (window.IANEditorPlayback?.getTime) {
      return window.IANEditorPlayback.getTime();
    }
    if (window.IANEditorTimeline?.getCurrentTime) {
      return window.IANEditorTimeline.getCurrentTime();
    }
    const video = document.getElementById("videoPreview");
    return video ? video.currentTime || 0 : 0;
  }

  function play() {
    try {
      setupAudioContext();
      if (audioContext && audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
      }
    } catch (_) {}

    isPlaying = true;
    lastTime = -1;

    if (playbackTimer !== null) {
      cancelAnimationFrame(playbackTimer);
      playbackTimer = null;
    }

    function tick() {
      if (!isPlaying) return;

      const time = getMasterClockTime();
      if (Math.abs(time - lastTime) > 0.015) {
        syncAudio(time, true);
        lastTime = time;
      }

      playbackTimer = requestAnimationFrame(tick);
    }

    tick();
  }

  function pause() {
    isPlaying = false;

    if (playbackTimer !== null) {
      cancelAnimationFrame(playbackTimer);
      playbackTimer = null;
    }

    audioPlayers.forEach(player => {
      if (!player.audio.paused) {
        player.audio.pause();
      }
    });
  }

  function seek(time) {
    lastTime = -1;
    syncAudio(Math.max(0, time), isPlaying);
  }

  function setVolume(clipId, value) {
    const player = audioPlayers.get(clipId);
    const clamped = Math.max(0, Math.min(2, Number(value) || 0));

    if (editor.clips) {
      const clip = editor.clips.find(c => c.id === clipId);
      if (clip) clip.volume = clamped;
    }

    if (!player) return;
    player.volume = clamped;

    const muted = isClipEffectivelyMuted(player.clip, player);
    if (player.gain) {
      player.gain.gain.value = muted ? 0 : player.volume;
    } else {
      player.audio.volume = Math.min(1, player.volume);
    }
  }

  function mute(clipId, shouldMute = true) {
    const player = audioPlayers.get(clipId);
    const flag = Boolean(shouldMute);

    if (editor.clips) {
      const clip = editor.clips.find(c => c.id === clipId);
      if (clip) clip.muted = flag;
    }

    if (!player) return;
    player.muted = flag;

    if (player.gain) {
      player.gain.gain.value = player.muted ? 0 : player.volume;
    } else {
      player.audio.muted = player.muted;
    }
  }

  function setMasterVolume(value) {
    try {
      setupAudioContext();
      if (masterGain) {
        masterGain.gain.value = Math.max(0, Math.min(2, Number(value) || 0));
      }
    } catch (_) {}
  }

  function stopAll() {
    pause();
    audioPlayers.forEach(player => {
      try {
        player.audio.currentTime = 0;
      } catch (_) {}
    });
  }

  window.IANEditorAudio = {
    play,
    pause,
    seek,
    sync: syncAudio,
    stop: stopAll,
    setVolume,
    mute,
    setMasterVolume
  };
})();
