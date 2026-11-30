import { computeFormants } from './constants';
import type { VocalApparatusState } from './types';

/**
 * Real-time Web Audio API formant voice synthesizer for Variant 2.
 * Models a glottal pulse source + aspiration noise routed through
 * parallel F1/F2/F3 vocal tract bandpass resonators, nasal branch, and twang shelf.
 */
export class FormantSynth {
  private ctx: AudioContext | null = null;
  private glottalOsc: OscillatorNode | null = null;
  private subHarmonicOsc: OscillatorNode | null = null;
  private vibratoLfo: OscillatorNode | null = null;
  private vibratoGain: GainNode | null = null;

  private glottalTilt: BiquadFilterNode | null = null;
  private sourceGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;

  private f1Filter: BiquadFilterNode | null = null;
  private f2Filter: BiquadFilterNode | null = null;
  private f3Filter: BiquadFilterNode | null = null;

  private f3Gain: GainNode | null = null;
  private nasalGain: GainNode | null = null;

  private twangBoost: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;

  private isPlaying = false;
  private lastWaveBucket = -1;

  public get playing(): boolean {
    return this.isPlaying;
  }

  private buildGlottalWave(ctx: AudioContext, brightness01: number): PeriodicWave {
    const harmonics = 28;
    const real = new Float32Array(harmonics + 1);
    const imag = new Float32Array(harmonics + 1);
    // Higher brightness/closure flattens spectral roll-off (richer upper harmonics)
    const rolloff = 1.65 - brightness01 * 0.72;
    for (let k = 1; k <= harmonics; k++) {
      imag[k] = -1 / Math.pow(k, rolloff);
    }
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099;
      b1 = 0.963 * b1 + white * 0.296;
      data[i] = (b0 + b1 + white * 0.18) * 0.22;
    }
    return buffer;
  }

  public start(initialState: VocalApparatusState): void {
    if (this.isPlaying) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const glottalOsc = ctx.createOscillator();
    const subHarmonicOsc = ctx.createOscillator();
    subHarmonicOsc.type = 'triangle';

    const brightness = Math.min(1, Math.max(0, initialState.foldClosure / 100));
    this.lastWaveBucket = Math.round(brightness * 8);
    glottalOsc.setPeriodicWave(this.buildGlottalWave(ctx, brightness));

    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.type = 'sine';
    const vibratoGain = ctx.createGain();
    vibratoLfo.connect(vibratoGain);
    vibratoGain.connect(glottalOsc.detune);
    vibratoGain.connect(subHarmonicOsc.detune);

    const glottalTilt = ctx.createBiquadFilter();
    glottalTilt.type = 'lowpass';
    glottalTilt.frequency.setValueAtTime(3800, now);

    const sourceGain = ctx.createGain();
    sourceGain.gain.setValueAtTime(0.42, now);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.14, now);

    glottalOsc.connect(glottalTilt);
    subHarmonicOsc.connect(subGain);
    subGain.connect(glottalTilt);
    glottalTilt.connect(sourceGain);

    // Breathiness aspiration noise
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.createNoiseBuffer(ctx);
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1650, now);
    noiseFilter.Q.setValueAtTime(0.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.02, now);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);

    // Parallel vocal tract formant resonators (F1, F2, F3 + Nasal murmur)
    const f1Filter = ctx.createBiquadFilter();
    f1Filter.type = 'bandpass';
    f1Filter.Q.setValueAtTime(7.5, now);

    const f2Filter = ctx.createBiquadFilter();
    f2Filter.type = 'bandpass';
    f2Filter.Q.setValueAtTime(10.0, now);

    const f3Filter = ctx.createBiquadFilter();
    f3Filter.type = 'bandpass';
    f3Filter.Q.setValueAtTime(12.0, now);

    const nasalFilter = ctx.createBiquadFilter();
    nasalFilter.type = 'bandpass';
    nasalFilter.frequency.setValueAtTime(280, now);
    nasalFilter.Q.setValueAtTime(4.2, now);

    const f1Gain = ctx.createGain();
    const f2Gain = ctx.createGain();
    const f3Gain = ctx.createGain();
    const nasalGain = ctx.createGain();

    f1Gain.gain.setValueAtTime(1.15, now);
    f2Gain.gain.setValueAtTime(0.68, now);
    f3Gain.gain.setValueAtTime(0.28, now);
    nasalGain.gain.setValueAtTime(0.04, now);

    sourceGain.connect(f1Filter);
    sourceGain.connect(f2Filter);
    sourceGain.connect(f3Filter);
    sourceGain.connect(nasalFilter);

    noiseGain.connect(f1Filter);
    noiseGain.connect(f2Filter);
    noiseGain.connect(f3Filter);

    const twangBoost = ctx.createBiquadFilter();
    twangBoost.type = 'peaking';
    twangBoost.frequency.setValueAtTime(2850, now);
    twangBoost.Q.setValueAtTime(1.8, now);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(4, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.45, now + 0.08);

    f1Filter.connect(f1Gain);
    f2Filter.connect(f2Gain);
    f3Filter.connect(f3Gain);
    nasalFilter.connect(nasalGain);

    f1Gain.connect(twangBoost);
    f2Gain.connect(twangBoost);
    f3Gain.connect(twangBoost);
    nasalGain.connect(twangBoost);

    twangBoost.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    glottalOsc.start(now);
    subHarmonicOsc.start(now);
    vibratoLfo.start(now);
    noiseSource.start(now);

    this.glottalOsc = glottalOsc;
    this.subHarmonicOsc = subHarmonicOsc;
    this.vibratoLfo = vibratoLfo;
    this.vibratoGain = vibratoGain;
    this.glottalTilt = glottalTilt;
    this.sourceGain = sourceGain;
    this.noiseSource = noiseSource;
    this.noiseGain = noiseGain;
    this.f1Filter = f1Filter;
    this.f2Filter = f2Filter;
    this.f3Filter = f3Filter;
    this.f3Gain = f3Gain;
    this.nasalGain = nasalGain;
    this.twangBoost = twangBoost;
    this.masterGain = masterGain;

    this.isPlaying = true;
    this.update(initialState);
  }

  public update(state: VocalApparatusState): void {
    if (!this.isPlaying || !this.ctx) return;

    const now = this.ctx.currentTime;
    const ramp = 0.045;
    const formants = computeFormants(state);

    this.glottalOsc?.frequency.setTargetAtTime(state.foldTensionPitch, now, ramp);
    this.subHarmonicOsc?.frequency.setTargetAtTime(state.foldTensionPitch * 0.5, now, ramp);

    this.vibratoLfo?.frequency.setTargetAtTime(state.vibratoRate, now, ramp);
    this.vibratoGain?.gain.setTargetAtTime(state.vibratoDepth, now, ramp);

    // Refresh glottal harmonic spectrum when fold closure changes meaningfully
    const brightness = Math.min(1, Math.max(0, state.foldClosure / 100));
    const bucket = Math.round(brightness * 8);
    if (bucket !== this.lastWaveBucket && this.glottalOsc) {
      this.lastWaveBucket = bucket;
      this.glottalOsc.setPeriodicWave(this.buildGlottalWave(this.ctx, brightness));
    }

    // Spectral tilt reacts to fold thickness & closure
    const tiltCutoff =
      1800 + (state.foldClosure / 100) * 2600 + (state.twang / 100) * 1600 - (state.foldThickness / 100) * 550;
    this.glottalTilt?.frequency.setTargetAtTime(Math.max(950, tiltCutoff), now, ramp);

    // Formants F1 / F2 / F3
    this.f1Filter?.frequency.setTargetAtTime(formants.f1, now, ramp);
    this.f2Filter?.frequency.setTargetAtTime(formants.f2, now, ramp);
    this.f3Filter?.frequency.setTargetAtTime(formants.f3, now, ramp);

    // Pharyngeal yawn slightly narrows Q warmth
    const f1Q = 6.2 + (state.pharynxWidth / 100) * 3.0;
    this.f1Filter?.Q.setTargetAtTime(f1Q, now, ramp);

    // Twang boost around ~2.8 kHz
    this.twangBoost?.gain.setTargetAtTime(formants.twangBoostDb, now, ramp);
    this.f3Gain?.gain.setTargetAtTime(0.24 + (state.twang / 100) * 0.42, now, ramp);

    // Nasality when soft palate lowers
    this.nasalGain?.gain.setTargetAtTime(0.02 + formants.nasality * 0.55, now, ramp);

    // Subglottic pressure controls drive amplitude & aspiration breath noise when folds aren't tightly closed
    const pressureNorm = Math.min(1, Math.max(0.08, (state.subglotticPressure - 2) / 22));
    const closureRatio = state.foldClosure / 100;
    const breathAmount = Math.max(0, 1 - closureRatio) * 0.24 * pressureNorm;

    this.sourceGain?.gain.setTargetAtTime(0.18 + pressureNorm * 0.52 * (0.45 + closureRatio * 0.55), now, ramp);
    this.noiseGain?.gain.setTargetAtTime(breathAmount, now, ramp);

    const masterAmp = 0.22 + pressureNorm * 0.46;
    this.masterGain?.gain.setTargetAtTime(masterAmp, now, ramp);
  }

  public stop(): void {
    if (!this.isPlaying || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const master = this.masterGain;

    if (master) {
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.03);
    }

    const oscs = [this.glottalOsc, this.subHarmonicOsc, this.vibratoLfo, this.noiseSource];
    window.setTimeout(() => {
      oscs.forEach((node) => {
        try {
          node?.stop();
          node?.disconnect();
        } catch {
          // ignore already-stopped nodes
        }
      });
    }, 90);

    this.glottalOsc = null;
    this.subHarmonicOsc = null;
    this.vibratoLfo = null;
    this.vibratoGain = null;
    this.glottalTilt = null;
    this.sourceGain = null;
    this.noiseSource = null;
    this.noiseGain = null;
    this.f1Filter = null;
    this.f2Filter = null;
    this.f3Filter = null;
    this.f3Gain = null;
    this.nasalGain = null;
    this.twangBoost = null;
    this.masterGain = null;
    this.isPlaying = false;
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
