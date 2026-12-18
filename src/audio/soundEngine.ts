/**
 * Procedural Web Audio API synthesizer for BLOCK OUT!
 * Zero external audio files: generates soft looping marimba music
 * and tactile puzzle SFX (slide, pop, ice crack, gate unlock, win, lose, boosters).
 */

const MARIMBA_MELODY: (number | null)[] = [
  523.25, // C5
  null,
  659.25, // E5
  587.33, // D5
  523.25, // C5
  null,
  440.0, // A4
  392.0, // G4
  523.25, // C5
  659.25, // E5
  783.99, // G5
  null,
  659.25, // E5
  587.33, // D5
  523.25, // C5
  null,
];

const MARIMBA_BASS: (number | null)[] = [
  130.81, // C3
  null,
  null,
  null,
  174.61, // F3
  null,
  null,
  null,
  196.0, // G3
  null,
  null,
  null,
  174.61, // F3
  null,
  196.0, // G3
  null,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private musicEnabled = true;
  private soundEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.soundEnabled ? 0.7 : 0;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        enabled ? 0.24 : 0,
        this.ctx.currentTime,
        0.04
      );
    }
    if (enabled) {
      this.unlock();
    } else {
      this.stopMusicLoop();
    }
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        enabled ? 0.7 : 0,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  private playMarimbaNote(freq: number, duration: number, volume: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm marimba fundamental (sine) + woody 4th harmonic
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 4, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // ~290ms per 8th note (~103 BPM)
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || document.hidden) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.musicGain || ctx.state !== 'running') return;

      const idx = this.stepIndex % MARIMBA_MELODY.length;
      const mel = MARIMBA_MELODY[idx];
      const bass = MARIMBA_BASS[idx];
      if (mel !== null) {
        this.playMarimbaNote(mel, 0.48, 0.35, this.musicGain);
      }
      if (bass !== null) {
        this.playMarimbaNote(bass, 0.65, 0.42, this.musicGain);
      }
      this.stepIndex++;
    }, 290);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playSlide(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playPop(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Hollow LEGO pop + bright harmonic chime
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);

    // Sparkle overtone
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(1046.5, now + 0.04);
    cGain.gain.setValueAtTime(0.18, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    chime.connect(cGain);
    cGain.connect(this.sfxGain);
    chime.start(now + 0.04);
    chime.stop(now + 0.24);
  }

  public playIceCrack(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Crisp noise burst for frost shatter
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    // High crystalline ping
    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1760, now);
    ping.frequency.exponentialRampToValueAtTime(2640, now + 0.12);
    pGain.gain.setValueAtTime(0.16, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    ping.connect(pGain);
    pGain.connect(this.sfxGain);
    ping.start(now);
    ping.stop(now + 0.2);
  }

  public playGateUnlock(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [587.33, 739.99, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        if (this.sfxGain) this.playMarimbaNote(n, 0.25, 0.35, this.sfxGain);
      }, idx * 70);
    });
  }

  public playBooster(kind: 'freeze' | 'rocket' | 'ufo'): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (kind === 'freeze') {
      [1318.5, 1567.98, 2093].forEach((f, i) => {
        setTimeout(() => {
          if (this.sfxGain) this.playMarimbaNote(f, 0.35, 0.3, this.sfxGain);
        }, i * 65);
      });
    } else if (kind === 'rocket') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.28);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.linearRampToValueAtTime(1180, now + 0.14);
      osc.frequency.linearRampToValueAtTime(640, now + 0.28);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.33);
    }
  }

  public playWin(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        if (this.sfxGain) this.playMarimbaNote(f, 0.45, 0.42, this.sfxGain);
      }, idx * 90);
    });
  }

  public playLose(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [392.0, 369.99, 349.23, 293.66];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        if (this.sfxGain) this.playMarimbaNote(f, 0.38, 0.35, this.sfxGain);
      }, idx * 130);
    });
  }
}

export const soundEngine = new SoundEngine();
