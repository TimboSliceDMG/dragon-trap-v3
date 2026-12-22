export type MusicTrackKey = 'title' | 'level_0' | 'level_1' | 'level_2' | 'level_3' | 'level_4' | 'level_5';

export interface MusicTrackMeta {
  key: MusicTrackKey;
  title: string;
  subtitle: string;
  bpm: number;
  isSecret?: boolean;
}

export const MUSIC_TRACK_LIST: MusicTrackMeta[] = [
  { key: 'title', title: 'Neon Citadel', subtitle: 'Title Theme', bpm: 84 },
  { key: 'level_0', title: 'Rainy Courtyard', subtitle: 'Chamber 1 · Lofi', bpm: 80 },
  { key: 'level_1', title: 'Obsidian Midnight', subtitle: 'Chamber 2 · Dark Synth', bpm: 92 },
  { key: 'level_2', title: 'Twin Mirage', subtitle: 'Chamber 3 · Groove', bpm: 98 },
  { key: 'level_3', title: 'Crystalline Frost', subtitle: 'Chamber 4 · Glassy', bpm: 88 },
  { key: 'level_4', title: 'Citadel Outrun', subtitle: 'Chamber 5 · Boss', bpm: 112 },
  { key: 'level_5', title: 'Astral Courtyard', subtitle: 'Secret Chamber', bpm: 106, isSecret: true },
];

export interface SoundController {
  init: () => void;
  dispose: () => void;
  toggleMute: () => boolean;
  toggleMusic: () => boolean;
  setContextTrack: (trackKey: MusicTrackKey) => void;
  selectTrack: (trackKey: MusicTrackKey) => void;
  getCurrentTrack: () => MusicTrackKey;
  isMuted: () => boolean;
  isMusicOn: () => boolean;
  playPush: (chainCount?: number) => void;
  playPull: () => void;
  playDash: () => void;
  playHit: () => void;
  playTrap: () => void;
  playWin: () => void;
  playAchievement: () => void;
  playFireball: (type: 'fire' | 'frost' | 'arcane') => void;
  playPickup: () => void;
  playFreeze: () => void;
  playStep: () => void;
  playShieldBreak: () => void;
  playEquip: () => void;
  playUnlockSkill: () => void;
}

interface TrackPattern {
  stepMs: number;
  padType: OscillatorType;
  bassType: OscillatorType;
  leadType: OscillatorType;
  padCutoff: number;
  bassCutoff: number;
  leadCutoff: number;
  swing: number;
  bass: Array<number | null>;
  lead: Array<number | null>;
  chords: number[][];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
}

const TRACKS: Record<MusicTrackKey, TrackPattern> = {
  // Retro Lofi Synthwave Title Theme (84 BPM, D minor)
  title: {
    stepMs: 178,
    padType: 'sawtooth',
    bassType: 'triangle',
    leadType: 'triangle',
    padCutoff: 880,
    bassCutoff: 340,
    leadCutoff: 1550,
    swing: 0.02,
    bass: [73.42, null, 73.42, null, null, 87.31, null, null, 65.41, null, 65.41, null, 58.27, null, 65.41, null],
    lead: [293.66, null, 349.23, null, 440.0, null, 523.25, null, 440.0, null, 392.0, null, 349.23, null, 329.63, null],
    chords: [
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [116.54, 146.83, 174.61, 220.0], // Bbmaj7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [110.0, 130.81, 164.81, 196.0],  // Am7
    ],
    kickSteps: [0, 6, 8, 14],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
  },

  // Level 1: Stone Courtyard - Chill Rainy Rhodes Lofi (80 BPM, F minor)
  level_0: {
    stepMs: 187,
    padType: 'triangle',
    bassType: 'sine',
    leadType: 'sine',
    padCutoff: 760,
    bassCutoff: 240,
    leadCutoff: 1150,
    swing: 0.026,
    bass: [43.65, null, null, null, null, null, 43.65, null, 51.91, null, null, null, null, 58.27, null, null],
    lead: [null, null, 349.23, null, null, 415.3, null, 466.16, null, null, 523.25, null, 466.16, null, null, 349.23],
    chords: [
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [138.59, 174.61, 207.65, 261.63], // DbMaj7
      [116.54, 138.59, 174.61, 207.65], // Bbm7
      [130.81, 164.81, 196.0, 233.08],  // C7
    ],
    kickSteps: [0, 7, 10],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
  },

  // Level 2: Obsidian Vault - Moody Dark Lofi Synthwave (92 BPM, C minor)
  level_1: {
    stepMs: 163,
    padType: 'sawtooth',
    bassType: 'sawtooth',
    leadType: 'triangle',
    padCutoff: 640,
    bassCutoff: 420,
    leadCutoff: 1300,
    swing: 0.015,
    bass: [65.41, null, 65.41, 77.78, null, 65.41, null, null, 51.91, null, 51.91, 58.27, null, 65.41, null, 58.27],
    lead: [261.63, null, 311.13, null, 392.0, null, 349.23, null, 311.13, null, 293.66, null, 261.63, null, 233.08, null],
    chords: [
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [103.83, 130.81, 155.56, 196.0], // AbMaj7
      [116.54, 146.83, 174.61, 207.65], // Bb7
      [98.0, 123.47, 146.83, 174.61],  // G7
    ],
    kickSteps: [0, 3, 8, 10],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14, 15],
  },

  // Level 3: Twin Labyrinths - Syncopated Desert Synthwave Groove (98 BPM, G minor)
  level_2: {
    stepMs: 153,
    padType: 'sawtooth',
    bassType: 'triangle',
    leadType: 'square',
    padCutoff: 950,
    bassCutoff: 500,
    leadCutoff: 1650,
    swing: 0.012,
    bass: [49.0, 98.0, null, 49.0, null, 58.27, 98.0, null, 65.41, null, 65.41, null, 73.42, null, 58.27, null],
    lead: [392.0, null, 466.16, 523.25, null, 466.16, 392.0, null, 349.23, null, 392.0, 466.16, null, 349.23, 293.66, null],
    chords: [
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [155.56, 196.0, 233.08, 293.66], // EbMaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [146.83, 185.0, 220.0, 261.63],  // D7
    ],
    kickSteps: [0, 4, 8, 11, 14],
    snareSteps: [4, 12],
    hatSteps: [2, 4, 6, 10, 12, 14],
  },

  // Level 4: Frost Sanctum - Crystalline Glassy Lofi Synth (88 BPM, E minor)
  level_3: {
    stepMs: 170,
    padType: 'triangle',
    bassType: 'sine',
    leadType: 'sine',
    padCutoff: 1200,
    bassCutoff: 300,
    leadCutoff: 2100,
    swing: 0.018,
    bass: [82.41, null, null, 82.41, null, null, 65.41, null, 73.42, null, null, 73.42, null, 61.74, null, null],
    lead: [659.25, null, 587.33, null, 493.88, null, 392.0, null, 440.0, null, 493.88, null, 587.33, null, 659.25, null],
    chords: [
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [146.83, 185.0, 220.0, 293.66],  // D6
      [123.47, 146.83, 185.0, 220.0],  // Bm7
    ],
    kickSteps: [0, 6, 8],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
  },

  // Level 5: Dragonlord's Citadel - Driving Boss Outrun Synthwave (112 BPM, A minor)
  level_4: {
    stepMs: 134,
    padType: 'sawtooth',
    bassType: 'sawtooth',
    leadType: 'square',
    padCutoff: 1500,
    bassCutoff: 780,
    leadCutoff: 2300,
    swing: 0,
    bass: [
      55.0, 110.0, 55.0, 110.0, 43.65, 87.31, 43.65, 87.31,
      65.41, 130.81, 65.41, 130.81, 49.0, 98.0, 49.0, 98.0,
    ],
    lead: [
      440.0, null, 523.25, null, 659.25, 587.33, 523.25, null,
      587.33, null, 659.25, null, 783.99, 659.25, 523.25, 493.88,
    ],
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
    ],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatSteps: [2, 6, 10, 14, 15],
  },

  // Secret Level 6: The Astral Vault - Celestial Lofi Synthwave (106 BPM, F# minor)
  level_5: {
    stepMs: 141,
    padType: 'triangle',
    bassType: 'sawtooth',
    leadType: 'triangle',
    padCutoff: 1450,
    bassCutoff: 620,
    leadCutoff: 2400,
    swing: 0.01,
    bass: [
      92.5, null, 92.5, 110.0, null, 92.5, 123.47, null,
      73.42, null, 73.42, 82.41, null, 82.41, 92.5, null,
    ],
    lead: [
      369.99, null, 440.0, 554.37, null, 493.88, 440.0, null,
      554.37, null, 659.25, 587.33, null, 493.88, 440.0, null,
    ],
    chords: [
      [185.0, 220.0, 277.18, 329.63], // F#m7
      [146.83, 185.0, 220.0, 277.18], // DMaj7
      [164.81, 207.65, 246.94, 329.63], // E6
      [138.59, 164.81, 207.65, 246.94], // C#m7
    ],
    kickSteps: [0, 4, 7, 10, 12],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14, 15],
  },
};

class SoundEngine implements SoundController {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicOn = true;
  private currentTrack: MusicTrackKey = 'title';
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private nextStepTime = 0;

  init = () => {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();

          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.value = -10;
          this.compressor.knee.value = 12;
          this.compressor.ratio.value = 6;
          this.compressor.attack.value = 0.003;
          this.compressor.release.value = 0.12;
          this.compressor.connect(this.ctx.destination);

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : 1;
          this.masterGain.connect(this.compressor);

          this.musicBus = this.ctx.createGain();
          this.musicBus.gain.value = this.musicOn ? 0.78 : 0;
          this.musicBus.connect(this.masterGain);

          this.sfxBus = this.ctx.createGain();
          this.sfxBus.gain.value = 1.0;
          this.sfxBus.connect(this.masterGain);

          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          if (this.musicOn && this.musicTimer === null) {
            this.restartMusicLoop();
          }
        });
      } else if (this.musicOn && this.musicTimer === null) {
        this.restartMusicLoop();
      }
    } catch {
      // Ignore Web Audio init errors
    }
  };

  dispose = () => {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.compressor = null;
      this.masterGain = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.noiseBuffer = null;
    }
  };

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  isMuted = () => this.muted;
  isMusicOn = () => this.musicOn;
  getCurrentTrack = () => this.currentTrack;

  toggleMute = () => {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.015);
    }
    return this.muted;
  };

  toggleMusic = () => {
    this.musicOn = !this.musicOn;
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.78 : 0, now, 0.02);
    }
    if (this.musicOn) {
      this.restartMusicLoop();
    } else if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicOn;
  };

  setContextTrack = (trackKey: MusicTrackKey) => {
    if (this.currentTrack === trackKey && this.musicTimer !== null) return;
    this.currentTrack = trackKey;
    this.stepIdx = 0;
    if (this.musicOn && this.ctx) {
      this.restartMusicLoop();
    }
  };

  selectTrack = (trackKey: MusicTrackKey) => {
    this.init();
    this.currentTrack = trackKey;
    this.stepIdx = 0;
    if (!this.musicOn) {
      this.musicOn = true;
      if (this.ctx && this.musicBus) {
        const now = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setTargetAtTime(0.78, now, 0.02);
      }
    }
    if (this.ctx) {
      this.restartMusicLoop();
    }
  };

  private restartMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (!this.musicOn || !this.ctx) return;
    this.nextStepTime = this.ctx.currentTime + 0.04;
    this.scheduleAhead();
    this.musicTimer = window.setInterval(() => {
      this.scheduleAhead();
    }, 25);
  }

  private scheduleAhead() {
    if (this.muted || !this.musicOn || !this.ctx || !this.musicBus || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    // Recover cleanly if tab was backgrounded/suspended
    if (this.nextStepTime < now - 0.15) {
      this.nextStepTime = now + 0.04;
    }
    const lookaheadSec = 0.12;
    const pattern = TRACKS[this.currentTrack];
    while (this.nextStepTime < now + lookaheadSec) {
      this.scheduleStepAt(pattern, this.nextStepTime);
      this.nextStepTime += pattern.stepMs / 1000;
      this.stepIdx++;
    }
  }

  private scheduleStepAt(pattern: TrackPattern, stepTime: number) {
    const step = this.stepIdx % 16;
    const bar = Math.floor(this.stepIdx / 16) % pattern.chords.length;

    // 1. Warm Lofi / Synthwave Chords
    if (step === 0) {
      const chord = pattern.chords[bar];
      const dur = (pattern.stepMs * 15) / 1000;
      chord.forEach((freq, idx) => {
        this.playPadChordNote(
          freq,
          stepTime + idx * 0.016,
          dur,
          pattern.padType,
          pattern.padCutoff,
          idx % 2 === 0 ? -6 : 6,
          0.024
        );
      });
    }

    // 2. Bassline
    const bassFreq = pattern.bass[step];
    if (bassFreq) {
      this.playFilteredSynth(
        bassFreq,
        stepTime,
        (pattern.stepMs * (pattern.swing === 0 ? 0.95 : 1.9)) / 1000,
        pattern.bassType,
        pattern.bassCutoff,
        0.085
      );
    }

    // 3. Lead Melody
    if (bar !== 0 || step >= 8) {
      const leadFreq = pattern.lead[step];
      if (leadFreq) {
        const swing = step % 2 === 1 ? pattern.swing : 0;
        this.playFilteredSynth(
          leadFreq,
          stepTime + swing,
          (pattern.stepMs * 2.0) / 1000,
          pattern.leadType,
          pattern.leadCutoff,
          pattern.leadType === 'square' ? 0.028 : 0.04
        );
      }
    }

    // 4. Drums
    if (pattern.kickSteps.includes(step)) {
      this.playKick(stepTime, pattern.swing === 0 ? 0.19 : 0.14, pattern.swing === 0 ? 145 : 112);
    }
    if (pattern.snareSteps.includes(step)) {
      this.playSnare(stepTime, pattern.swing === 0 ? 0.1 : 0.065, pattern.swing === 0 ? 0.22 : 0.12);
    }
    if (pattern.hatSteps.includes(step)) {
      const swingOffset = step % 2 === 1 ? pattern.swing : 0;
      this.playHiHat(stepTime + swingOffset, step % 4 === 2 ? 0.024 : 0.015);
    }
  }

  private playPadChordNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    cutoff: number,
    detuneCents: number,
    vol: number
  ) {
    if (!this.ctx || !this.musicBus) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const endTime = startTime + duration + 0.03;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime(detuneCents, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff * 0.75, startTime);
      filter.frequency.linearRampToValueAtTime(cutoff, startTime + duration * 0.35);
      filter.frequency.exponentialRampToValueAtTime(Math.max(260, cutoff * 0.45), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0006, startTime + duration);
      gain.gain.linearRampToValueAtTime(0, endTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(startTime);
      osc.stop(endTime + 0.005);
    } catch {
      // Ignore scheduling errors
    }
  }

  private playFilteredSynth(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    cutoff: number,
    vol: number
  ) {
    if (!this.ctx || !this.musicBus) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const endTime = startTime + duration + 0.015;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.42), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
      gain.gain.linearRampToValueAtTime(0, endTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };

      osc.start(startTime);
      osc.stop(endTime + 0.005);
    } catch {
      // Ignore scheduling errors
    }
  }

  private playKick(startTime: number, vol: number, startHz = 120) {
    if (!this.ctx || !this.musicBus) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const endTime = startTime + 0.195;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, startTime);
      osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.12);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);
      gain.gain.linearRampToValueAtTime(0, endTime);
      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(startTime);
      osc.stop(endTime + 0.005);
    } catch {
      // Ignore kick errors
    }
  }

  private playSnare(startTime: number, vol: number, duration = 0.14) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1250, startTime);
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      const endTime = startTime + duration + 0.02;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      gain.gain.linearRampToValueAtTime(0, endTime);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      src.onended = () => {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      const offset = Math.random() * 0.5;
      src.start(startTime, offset);
      src.stop(endTime + 0.005);
    } catch {
      // Ignore snare errors
    }
  }

  private playHiHat(startTime: number, vol: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      // Soft lo-fi brushed shaker instead of a harsh high-pass click
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(4200, startTime);
      filter.Q.value = 1.1;

      const gain = this.ctx.createGain();
      const endTime = startTime + 0.075;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol * 0.52, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0006, startTime + 0.068);
      gain.gain.linearRampToValueAtTime(0, endTime);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      src.onended = () => {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      const offset = Math.random() * 0.5;
      src.start(startTime, offset);
      src.stop(endTime + 0.005);
    } catch {
      // Ignore hihat errors
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    vol = 0.12
  ) {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;
      const endTime = now + duration + 0.01;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      gain.gain.linearRampToValueAtTime(0, endTime);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(endTime + 0.005);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  private playNoise(duration: number, vol = 0.08) {
    if (this.muted || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    try {
      const now = this.ctx.currentTime;
      const endTime = now + duration + 0.015;
      const source = this.ctx.createBufferSource();
      source.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      gain.gain.linearRampToValueAtTime(0, endTime);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      source.start(now);
      source.stop(endTime + 0.005);
    } catch {
      // Ignore noise errors
    }
  }

  playPush = (chainCount = 1) => {
    const base = 135 - (chainCount - 1) * 18;
    this.playTone(base, 65, 0.11, 'triangle', 0.17);
    this.playNoise(0.1, 0.07 + chainCount * 0.02);
  };

  playPull = () => {
    this.playTone(95, 145, 0.1, 'triangle', 0.14);
    this.playNoise(0.08, 0.06);
  };

  playDash = () => {
    this.playTone(320, 740, 0.15, 'sine', 0.12);
    this.playNoise(0.12, 0.06);
  };

  playHit = () => {
    this.playTone(190, 48, 0.28, 'sawtooth', 0.18);
    this.playNoise(0.22, 0.12);
  };

  playTrap = () => {
    this.playTone(523.25, 659.25, 0.18, 'triangle', 0.16);
    window.setTimeout(() => this.playTone(783.99, 1046.5, 0.26, 'triangle', 0.16), 105);
  };

  playWin = () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n * 1.015, 0.28, 'triangle', 0.16), idx * 115);
    });
  };

  playAchievement = () => {
    this.playTone(659.25, 659.25, 0.14, 'sine', 0.13);
    window.setTimeout(() => this.playTone(880.0, 880.0, 0.16, 'sine', 0.13), 85);
    window.setTimeout(() => this.playTone(1318.51, 1318.51, 0.34, 'triangle', 0.14), 170);
  };

  playFireball = (type: 'fire' | 'frost' | 'arcane') => {
    if (type === 'frost') {
      this.playTone(720, 320, 0.16, 'sine', 0.11);
    } else if (type === 'arcane') {
      this.playTone(440, 210, 0.2, 'sawtooth', 0.1);
    } else {
      this.playTone(260, 92, 0.18, 'sawtooth', 0.12);
    }
  };

  playPickup = () => {
    this.playTone(587.33, 880, 0.14, 'sine', 0.14);
    window.setTimeout(() => this.playTone(880, 1174.66, 0.18, 'triangle', 0.13), 75);
  };

  playFreeze = () => {
    this.playTone(980, 420, 0.3, 'sine', 0.15);
  };

  playStep = () => {
    this.playTone(110, 70, 0.04, 'sine', 0.03);
  };

  playShieldBreak = () => {
    this.playTone(880, 310, 0.22, 'triangle', 0.16);
    window.setTimeout(() => this.playTone(1240, 520, 0.16, 'sine', 0.12), 45);
    this.playNoise(0.14, 0.09);
  };

  playEquip = () => {
    this.playTone(420, 620, 0.09, 'triangle', 0.12);
    window.setTimeout(() => this.playTone(620, 780, 0.1, 'sine', 0.1), 55);
  };

  playUnlockSkill = () => {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n * 1.01, 0.2, 'triangle', 0.13), idx * 70);
    });
  };
}

export const soundEngine: SoundController = new SoundEngine();

// Prevent duplicate overlapping audio loops during Vite HMR hot-reloads
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    soundEngine.dispose();
  });
}
