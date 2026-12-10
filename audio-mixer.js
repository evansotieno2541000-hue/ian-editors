
(() => {
  const editor = window.IANEditor || (window.IANEditor = {});
  const rightPanel = document.querySelector(".right-panel");

  if (!rightPanel) {
    console.warn("IAN Audio Mixer: Right panel not found.");
    return;
  }

  if (document.getElementById("ianAudioMixer")) return;

  editor.audioMixer = {
    master: 100,
    video: 100,
    music: 100,
    voice: 100,
    muted: false
  };

  const panel = document.createElement("section");
  panel.id = "ianAudioMixer";

  panel.style.cssText = `
    margin-top:18px;
    padding:16px;
    background:#202027;
    border:1px solid #383842;
    border-radius:12px;
    color:white;
  `;

  panel.innerHTML = `
    <h3 style="margin:0 0 14px;font-size:16px;">Audio Mixer</h3>

    <div id="ianMixerControls"></div>

    <button id="ianMuteAll"
      style="width:100%;padding:10px;margin-top:8px;background:#873c48;color:white;border:0;border-radius:7px;cursor:pointer;">
      Mute All
    </button>

    <button id="ianMixerReset"
      style="width:100%;padding:10px;margin-top:8px;background:#34343f;color:white;border:1px solid #555;border-radius:7px;cursor:pointer;">
      Reset Volumes
    </button>

    <p style="font-size:11px;color:#999;line-height:1.5;">
      These controls adjust preview audio. Export audio mixing still needs integration.
    </p>
  `;

  rightPanel.appendChild(panel);

  const controls = document.getElementById("ianMixerControls");

  const fields = [
    { key: "master", label: "Master Volume" },
    { key: "video", label: "Video Audio" },
    { key: "music", label: "Music Tracks" },
    { key: "voice", label: "Voice Recordings" }
  ];

  const sliders = {};

  fields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "15px";

    const heading = document.createElement("div");
    heading.style.cssText =
      "display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;";

    const label = document.createElement("span");
    label.textContent = field.label;

    const output = document.createElement("span");
    output.style.color = "#aaa";
    output.textContent = "100%";

    heading.append(label, output);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 100;
    slider.value = 100;
    slider.style.width = "100%";

    slider.addEventListener("input", () => {
      editor.audioMixer[field.key] = Number(slider.value);
      output.textContent = `${slider.value}%`;
      applyVolumes();
    });

    sliders[field.key] = { slider, output };

    wrapper.append(heading, slider);
    controls.appendChild(wrapper);
  });

  function applyVolumes() {
    const settings = editor.audioMixer;
    const master = settings.muted ? 0 : settings.master / 100;

    // Main video volume.
    const video = document.getElementById("videoPreview");

    if (video) {
      video.volume = master * settings.video / 100;
    }

    // Separate audio tracks.
    const clips = editor.clips || [];

    clips.forEach(clip => {
      if (clip.type !== "audio") return;

      const element = clip.audioElement;

      if (!element) return;

      const category = clip.category === "voice" ? "voice" : "music";

      element.volume = master * settings[category] / 100;
    });

    window.IANEditorAudio?.setMasterVolume?.(master);

    editor.audioMixer.lastApplied = Date.now();
  }

  document.getElementById("ianMuteAll").addEventListener("click", event => {
    editor.audioMixer.muted = !editor.audioMixer.muted;

    event.currentTarget.textContent =
      editor.audioMixer.muted ? "Unmute All" : "Mute All";

    applyVolumes();
  });

  document.getElementById("ianMixerReset").addEventListener("click", () => {
    editor.audioMixer = {
      master: 100,
      video: 100,
      music: 100,
      voice: 100,
      muted: false
    };

    fields.forEach(field => {
      sliders[field.key].slider.value = 100;
      sliders[field.key].output.textContent = "100%";
    });

    document.getElementById("ianMuteAll").textContent = "Mute All";

    applyVolumes();
  });

  window.IANEditorMixer = {
    apply: applyVolumes,
    mute() {
      editor.audioMixer.muted = true;
      applyVolumes();
    },
    unmute() {
      editor.audioMixer.muted = false;
      applyVolumes();
    },
    getSettings: () => ({ ...editor.audioMixer })
  };

  applyVolumes();

  console.log("IAN EDITORS audio mixer loaded.");
})();
