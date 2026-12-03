export function createSound() {
  let context;
  let master;
  let background;
  let melody;
  let index = 0;
  let enabled = false;

  function note(frequency, delay, duration, volume, type = "sine") {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  return {
    toggle(on) {
      enabled = on;
      if (!on) {
        clearInterval(melody);
        melody = null;
        if (master) master.gain.value = 0;
        return;
      }
      try {
        if (!context) {
          context = new AudioContext();
          master = context.createGain();
          master.connect(context.destination);
          const data = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
          const samples = data.getChannelData(0);
          let value = 0;
          for (let i = 0; i < samples.length; i += 1) {
            value = (value + (Math.random() * 2 - 1) * 0.022) * 0.975;
            samples[i] = value * Math.sin(Math.PI * i / samples.length);
          }
          background = context.createBufferSource();
          background.buffer = data;
          background.loop = true;
          const gain = context.createGain();
          gain.gain.value = 0.34;
          background.connect(gain).connect(master);
          background.start();
        }
        master.gain.value = 0.45;
        context.resume().catch(() => {});
        const notes = [261.63, 329.63, 392, 440, 392, 329.63, 293.66, 329.63];
        if (!melody) melody = setInterval(() => note(notes[index++ % notes.length], 0, 0.85, 0.022), 920);
      } catch {
        enabled = false;
      }
    },
    play(cue) {
      if (!enabled || !context || !master) return;
      if (cue === "creak") [145, 131].forEach((value, i) => note(value, i * 0.075, 0.15, 0.05, "triangle"));
      if (cue === "collapse") [98, 76].forEach((value, i) => note(value, i * 0.055, 0.21, 0.17, "triangle"));
      if (cue === "storm") note(64, 0, 0.7, 0.16, "triangle");
      if (cue === "tick") note(425, 0, 0.12, 0.12);
      if (cue === "loss") [290, 195].forEach((value, i) => note(value, i * 0.13, 0.36, 0.12, "triangle"));
      if (cue === "wood") note(120, 0, 0.16, 0.15, "triangle");
      if (cue === "star") [392, 523.25].forEach((value, i) => note(value, i * 0.10, 0.25, 0.13));
      if (cue === "win") [392, 493.88, 587.33, 783.99].forEach((value, i) => note(value, i * 0.12, 0.35, 0.12, "triangle"));
    }
  };
}
