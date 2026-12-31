export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buzzOsc: OscillatorNode | null = null;
  private buzzGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private muted = false;
  private pollenCombo = 0;
  private lastPollenTime = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this.initContinuousLoops();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private initContinuousLoops(): void {
    if (!this.ctx || !this.masterGain) return;

    // Subtle soft fly-wing buzz (gentle filtered triangle wave, never harsh!)
    const buzzOsc = this.ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.value = 148;

    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.value = 260;
    buzzFilter.Q.value = 3.2;

    const buzzGain = this.ctx.createGain();
    buzzGain.gain.value = 0.0;

    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(buzzGain);
    buzzGain.connect(this.masterGain);
    buzzOsc.start();

    this.buzzOsc = buzzOsc;
    this.buzzGain = buzzGain;

    // Atmospheric dark-forest gentle wind noise bed
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 310;

    const ambientGain = this.ctx.createGain();
    ambientGain.gain.value = 0.06;

    windSrc.connect(windFilter);
    windFilter.connect(ambientGain);
    ambientGain.connect(this.masterGain);
    windSrc.start();
    this.ambientGain = ambientGain;
  }

  public setRunningState(isPlaying: boolean, speedRatio: number, isJumping: boolean): void {
    if (!this.ctx || !this.buzzGain || !this.buzzOsc || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const targetBuzz = isPlaying ? 0.026 + speedRatio * 0.014 : 0.0;
    this.buzzGain.gain.setTargetAtTime(targetBuzz, now, 0.08);
    this.buzzOsc.frequency.setTargetAtTime(140 + speedRatio * 42 + (isJumping ? 28 : 0), now, 0.06);
    this.ambientGain.gain.setTargetAtTime(isPlaying ? 0.075 : 0.035, now, 0.25);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playLaneSwitch(): void {
    this.playToneSweep(280, 440, 0.085, 'sine', 0.14);
  }

  public playJump(): void {
    this.playToneSweep(260, 620, 0.16, 'triangle', 0.2);
  }

  public playDive(): void {
    this.playToneSweep(480, 175, 0.14, 'triangle', 0.18);
  }

  public playPollen(): void {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.lastPollenTime < 750) {
      this.pollenCombo = Math.min(10, this.pollenCombo + 1);
    } else {
      this.pollenCombo = 0;
    }
    this.lastPollenTime = now;
    const baseFreq = 620 * Math.pow(1.06, this.pollenCombo);
    this.playToneSweep(baseFreq, baseFreq * 1.28, 0.11, 'sine', 0.16);
  }

  public playPowerup(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.04, 0.15, 'triangle', 0.18), idx * 55);
    });
  }

  public playSpeedFlask(): void {
    const notes = [440, 659.25, 880, 1318.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.18, 0.14, 'sine', 0.2), idx * 42);
    });
    this.playToneSweep(320, 1180, 0.34, 'triangle', 0.16);
  }

  public playWebTrap(): void {
    this.playToneSweep(310, 140, 0.22, 'sawtooth', 0.2);
    setTimeout(() => this.playToneSweep(140, 210, 0.18, 'triangle', 0.18), 110);
  }

  public playWebEscape(): void {
    this.playToneSweep(520, 1040, 0.16, 'triangle', 0.2);
    setTimeout(() => this.playToneSweep(780, 1320, 0.18, 'sine', 0.18), 65);
  }

  public playLevelUp(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.03, 0.16, 'triangle', 0.17), idx * 70);
    });
  }

  public playImmortalityFlask(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.08, 0.24, 'sine', 0.2), idx * 55);
    });
  }

  public playImmortalSmash(): void {
    this.playToneSweep(340, 780, 0.16, 'triangle', 0.22);
    setTimeout(() => this.playToneSweep(660, 990, 0.12, 'sine', 0.14), 45);
  }

  public playPerfectPass(): void {
    this.playToneSweep(740, 1180, 0.14, 'sine', 0.18);
    setTimeout(() => this.playToneSweep(980, 1480, 0.18, 'triangle', 0.16), 70);
  }

  public playShopBuy(): void {
    this.playToneSweep(587.33, 880, 0.12, 'sine', 0.2);
    setTimeout(() => this.playToneSweep(880, 1174.66, 0.16, 'triangle', 0.18), 65);
  }

  public playGroundErupt(): void {
    this.playToneSweep(110, 48, 0.28, 'sawtooth', 0.22);
    this.playToneSweep(260, 520, 0.16, 'triangle', 0.15);
  }

  public playBiomeChange(): void {
    const notes = [392, 523.25, 659.25];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.05, 0.28, 'sine', 0.16), idx * 95);
    });
  }

  public playBirdScreech(): void {
    this.playToneSweep(1850, 1150, 0.18, 'sawtooth', 0.12);
    setTimeout(() => this.playToneSweep(1180, 920, 0.22, 'triangle', 0.14), 110);
  }

  public playDevUnlock(): void {
    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.04, 0.14, 'triangle', 0.19), idx * 65);
    });
  }

  public playCastleFanfare(): void {
    this.playToneSweep(110, 98, 0.9, 'sawtooth', 0.16);
    const notes = [196, 293.66, 392, 466.16, 587.33];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.02, 0.55, 'triangle', 0.18), idx * 140);
    });
  }

  public playBossShoot(): void {
    this.playToneSweep(740, 1320, 0.12, 'triangle', 0.18);
    this.playToneSweep(480, 960, 0.09, 'sine', 0.11);
  }

  public playBossHit(): void {
    this.playToneSweep(260, 120, 0.16, 'sawtooth', 0.22);
    this.playToneSweep(620, 940, 0.18, 'triangle', 0.18);
  }

  public playBossDefeat(): void {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.04, 0.34, 'triangle', 0.22), idx * 105);
    });
  }

  public playArtifactFound(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.05, 0.22, 'triangle', 0.22), idx * 65);
    });
  }

  public playArtifactInsert(): void {
    this.playToneSweep(440, 880, 0.18, 'triangle', 0.22);
    setTimeout(() => this.playToneSweep(880, 1320, 0.22, 'sine', 0.2), 90);
  }

  public playVictoryFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 1.03, 0.28, 'triangle', 0.22), idx * 95);
    });
  }

  public playNearMiss(): void {
    this.playToneSweep(540, 880, 0.13, 'sine', 0.12);
  }

  public playStumble(): void {
    this.playToneSweep(190, 85, 0.22, 'sawtooth', 0.24);
  }

  public playShieldBreak(): void {
    this.playToneSweep(720, 220, 0.28, 'sawtooth', 0.22);
    this.playToneSweep(980, 440, 0.24, 'triangle', 0.18);
  }

  public playGameOver(): void {
    const notes = [360, 290, 220, 145];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playToneSweep(f, f * 0.88, 0.2, 'sawtooth', 0.2), idx * 95);
    });
  }

  private playToneSweep(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
