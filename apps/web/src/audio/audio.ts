export class StreamAudio {
  private context?: AudioContext;
  private gain?: GainNode;
  private source?: AudioBufferSourceNode;
  private volume = 0.25;

  async unlock() {
    this.context ??= new AudioContext();
    const context = this.context;
    if (!this.gain) {
      this.gain = context.createGain();
      this.gain.gain.value = 0;
      this.gain.connect(context.destination);
    }
    await context.resume();
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.source && this.context && this.gain)
      this.gain.gain.setTargetAtTime(this.volume * 0.16, this.context.currentTime, 0.08);
  }

  start() {
    const {context, gain} = this;
    if (!context || !gain || this.source) return;
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let filtered = 0;
    for (let i = 0; i < samples.length; i++) {
      filtered = (filtered + (Math.random() * 2 - 1) * 0.08) / 1.08;
      samples[i] = filtered * Math.min(1, i / 600, (samples.length - i) / 600);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
    this.source = source;
    this.setVolume(this.volume);
  }

  stop() {
    const {context, gain, source} = this;
    if (!context || !gain || !source) return;
    source.stop();
    source.disconnect();
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setValueAtTime(0, context.currentTime);
    this.source = undefined;
  }
}
