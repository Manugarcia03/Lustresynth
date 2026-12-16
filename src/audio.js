// Sound engine on top of Tone.js (loaded as the global `Tone` in index.html).

const PRESETS = {
  pad: { label: 'Warm pad', options: { oscillator: { type: 'fatsawtooth', count: 3, spread: 24 }, envelope: { attack: 0.12, decay: 0.4, sustain: 0.75, release: 1.6 } }, gain: -16 },
  keys: { label: 'Soft keys', options: { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 1.2, sustain: 0.3, release: 1.4 } }, gain: -8 },
  glass: { label: 'Glass', options: { oscillator: { type: 'fatsine', count: 2, spread: 12 }, envelope: { attack: 0.02, decay: 0.6, sustain: 0.55, release: 2.2 } }, gain: -10 }
};

export const SOUND_PRESETS = Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label }));

export class Engine {
  constructor() {
    this.synth = null;
    this.held = [];
    this.arpOn = false;
    this.arpTimer = null;
    this.arpStep = 0;
  }

  async start() {
    const T = window.Tone;
    await T.start();
    this.filter = new T.Filter(1500, 'lowpass');
    this.reverb = new T.Reverb({ decay: 3.5, wet: 0.28 });
    this.out = new T.Volume(-14);
    this.filter.chain(this.reverb, this.out, T.Destination);
    // Taps for the visuals: what the speakers actually get.
    this.wave = new T.Analyser('waveform', 1024);
    this.fft = new T.Analyser('fft', 512);
    this.out.connect(this.wave);
    this.out.connect(this.fft);
    this.peak = 0.02;
    if (this.reverb.generate) await this.reverb.generate();
    this.setPreset(this.pendingPreset || 'pad');
  }

  setPreset(id) {
    const T = window.Tone;
    if (!this.filter) { this.pendingPreset = id; return; }
    const p = PRESETS[id] || PRESETS.pad;
    const notes = this.held;
    if (this.synth) { this.synth.releaseAll(); this.synth.dispose(); }
    this.synth = new T.PolySynth(T.Synth, p.options);
    this.synth.maxPolyphony = 16;
    this.synth.volume.value = p.gain;
    this.synth.connect(this.filter);
    this.held = [];
    if (notes.length) this.playChord(notes);
  }

  // Holds a chord. Notes shared with the previous chord keep ringing.
  playChord(midiNotes) {
    if (!this.synth) return;
    const T = window.Tone;
    const freq = (m) => T.Frequency(m, 'midi').toFrequency();
    const next = [...midiNotes];
    if (this.arpOn) { this.held = next; return; }
    const off = this.held.filter((m) => !next.includes(m));
    const on = next.filter((m) => !this.held.includes(m));
    if (off.length) this.synth.triggerRelease(off.map(freq));
    if (on.length) this.synth.triggerAttack(on.map(freq), undefined, 0.7);
    this.held = next;
  }

  // A soft click to count in, and to count down the last beats before a chord change.
  click(accent = false) {
    const T = window.Tone;
    if (!T || !this.filter) return;
    if (!this.clicker) {
      this.clicker = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 } }).toDestination();
      this.clicker.volume.value = -20;
    }
    this.clicker.triggerAttackRelease(accent ? 1568 : 1175, 0.03);
  }

  stop() {
    if (this.synth) this.synth.releaseAll();
    this.held = [];
  }

  setVolume(v) {
    if (this.out) this.out.volume.rampTo(-40 + 34 * Math.pow(v, 0.7), 0.08);
  }

  setBrightness(b) {
    if (this.filter) this.filter.frequency.rampTo(300 * Math.pow(20, b), 0.08);
  }

  // Loudness (0..1, relative to recent peaks) and spectral brightness (0..1)
  // of the output, for the visuals. Null before the sound starts.
  measure() {
    if (!this.wave) return null;
    const w = this.wave.getValue();
    let sum = 0;
    for (let i = 0; i < w.length; i++) sum += w[i] * w[i];
    const rms = Math.sqrt(sum / w.length);
    this.peak = Math.max(rms, this.peak * 0.9995, 0.02);
    const f = this.fft.getValue();
    const hz = window.Tone.getContext().sampleRate / 2 / f.length;
    let num = 0, den = 0;
    for (let i = 2; i < f.length; i++) {
      const mag = Math.pow(10, f[i] / 20);
      num += mag * i * hz; den += mag;
    }
    const centroid = den > 1e-6 ? num / den : 0;
    const bright = Math.max(0, Math.min(1, Math.log2(Math.max(centroid, 1) / 250) / Math.log2(4000 / 250)));
    return { level: rms / this.peak, bright, on: rms > 0.002 };
  }

  // Pinch turns the held chord into an arpeggio.
  setArp(on) {
    if (on === this.arpOn || !this.synth) return;
    const T = window.Tone;
    const freq = (m) => T.Frequency(m, 'midi').toFrequency();
    this.arpOn = on;
    if (on) {
      const notes = this.held;
      this.synth.releaseAll();
      this.held = notes;
      this.arpStep = 0;
      this.arpTimer = setInterval(() => {
        if (!this.held.length) return;
        const upper = [...this.held].sort((a, b) => a - b).slice(1);
        const seq = upper.concat(upper.slice(1, -1).reverse());
        const n = seq[this.arpStep % seq.length];
        this.arpStep++;
        this.synth.triggerAttackRelease(freq(n), 0.25, undefined, 0.6);
        if (this.onNote) this.onNote(n);
      }, 140);
    } else {
      clearInterval(this.arpTimer);
      const notes = this.held;
      this.held = [];
      this.playChord(notes);
    }
  }
}
