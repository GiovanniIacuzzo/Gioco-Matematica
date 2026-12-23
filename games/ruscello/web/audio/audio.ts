interface River { sources: AudioBufferSourceNode[]; envelope: GainNode }

export class StreamAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private river?: River;
  private textures?: AudioBuffer[];
  private volume = .25;

  async unlock() {
    if (!this.context) {
      const context = this.context = new AudioContext();
      this.master = context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(context.destination);
    }
    await this.context.resume();
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(volume, this.context.currentTime, .08);
  }

  private texture(context: AudioContext, seconds: number, damping: number) {
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    // Run once to warm up from the end of the periodic sequence, then filter in place.
    let low = 0;
    for (const sample of samples) low += (sample-low)*damping;
    for (let i=0; i<samples.length; i++) {
      low += (samples[i]!-low)*damping;
      samples[i] = low;
    }
    return buffer;
  }

  start() {
    const {context, master} = this;
    if (!context || !master || this.river) return;
    this.textures ??= [this.texture(context,19,.045), this.texture(context,13,.18)];
    const envelope = context.createGain();
    envelope.gain.value = 0;
    envelope.connect(master);
    const sources = this.textures.map((texture,i) => {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = i ? 'bandpass' : 'lowpass';
      filter.frequency.value = i ? 1350 : 510;
      filter.Q.value = i ? .9 : .65;
      const weight = context.createGain();
      weight.gain.value = i ? .45 : .7;
      source.buffer = texture;
      source.loop = true;
      source.connect(filter).connect(weight).connect(envelope);
      source.onended = () => { source.disconnect(); filter.disconnect(); weight.disconnect(); };
      source.start(0, Math.random()*texture.duration);
      return source;
    });
    this.river = {sources, envelope};
  }

  motion(rms: number) {
    if (!this.river || !this.context || !Number.isFinite(rms)) return;
    const activity = Math.max(0, Math.min(1, (rms-.035)/1.8));
    this.river.envelope.gain.setTargetAtTime(.42*Math.sqrt(activity), this.context.currentTime, .18);
  }

  cue(frequencies: number[]) {
    const {context, master} = this;
    if (!context || !master || context.state !== 'running' || this.volume === 0) return;
    frequencies.forEach((frequency,i) => {
      const time = context.currentTime + i*.075;
      const oscillator = context.createOscillator();
      const env = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.connect(env).connect(master);
      env.gain.setValueAtTime(0,time);
      env.gain.linearRampToValueAtTime(.055,time+.012);
      env.gain.exponentialRampToValueAtTime(.0001,time+.19);
      oscillator.onended = () => { oscillator.disconnect(); env.disconnect(); };
      oscillator.start(time);
      oscillator.stop(time+.2);
    });
  }

  stop() {
    const {context, river} = this;
    if (!context || !river) return;
    this.river = undefined;
    const time = context.currentTime;
    river.envelope.gain.cancelScheduledValues(time);
    river.envelope.gain.setTargetAtTime(0,time,.045);
    for (const source of river.sources) source.stop(time+.18);
    const last = river.sources.at(-1);
    if (last) {
      const cleanup = last.onended;
      last.onended = (event) => { cleanup?.call(last,event); river.envelope.disconnect(); };
    }
  }

  dispose() {
    this.stop();
    void this.context?.close().catch(() => undefined);
    this.textures = undefined;
    this.master = undefined;
    this.context = undefined;
  }
}
