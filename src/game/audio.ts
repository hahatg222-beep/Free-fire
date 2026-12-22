import type { WeaponId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Looping ambience handles
  private planeOscA: OscillatorNode | null = null;
  private planeOscB: OscillatorNode | null = null;
  private planeNoise: AudioBufferSourceNode | null = null;
  private planeGain: GainNode | null = null;
  private planeFilter: BiquadFilterNode | null = null;
  private planeDesired: { active: boolean; view: 'cabin' | 'exterior' } = { active: false, view: 'cabin' };

  private windNoise: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windDesired: { active: boolean; altRatio: number } = { active: false, altRatio: 1 };

  // Synthesized BGM loop schedulers (Intro & Lobby)
  private introBgmTimer: number | null = null;
  private introBgmStep = 0;
  private introBgmDesired = false;

  private lobbyBgmTimer: number | null = null;
  private lobbyBgmStep = 0;
  private lobbyBgmDesired = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    // Re-sync loops if caller requested them before audio unlocked
    if (this.planeDesired.active && !this.muted) {
      this.setPlaneAmbience(true, this.planeDesired.view);
    }
    if (this.windDesired.active && !this.muted) {
      this.setParachuteWind(true, this.windDesired.altRatio);
    }
    if (this.introBgmDesired && !this.muted) {
      this.startIntroBgmLoop();
    }
    if (this.lobbyBgmDesired && !this.muted) {
      this.startLobbyBgmLoop();
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.stopLoopNodesOnly();
    } else {
      if (this.planeDesired.active) this.setPlaneAmbience(true, this.planeDesired.view);
      if (this.windDesired.active) this.setParachuteWind(true, this.windDesired.altRatio);
      if (this.introBgmDesired) this.startIntroBgmLoop();
      if (this.lobbyBgmDesired) this.startLobbyBgmLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private stopLoopNodesOnly(): void {
    try { this.planeOscA?.stop(); } catch { /* noop */ }
    try { this.planeOscB?.stop(); } catch { /* noop */ }
    try { this.planeNoise?.stop(); } catch { /* noop */ }
    this.planeOscA?.disconnect();
    this.planeOscB?.disconnect();
    this.planeNoise?.disconnect();
    this.planeFilter?.disconnect();
    this.planeGain?.disconnect();
    this.planeOscA = null;
    this.planeOscB = null;
    this.planeNoise = null;
    this.planeFilter = null;
    this.planeGain = null;

    try { this.windNoise?.stop(); } catch { /* noop */ }
    this.windNoise?.disconnect();
    this.windFilter?.disconnect();
    this.windGain?.disconnect();
    this.windNoise = null;
    this.windFilter = null;
    this.windGain = null;

    this.stopIntroBgmLoop();
    this.stopLobbyBgmLoop();
  }

  public stopAllLoops(): void {
    this.planeDesired.active = false;
    this.windDesired.active = false;
    this.introBgmDesired = false;
    this.lobbyBgmDesired = false;
    this.stopLoopNodesOnly();
  }

  private playSynthTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    cutoffHz = 2200
  ): void {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private stopIntroBgmLoop(): void {
    if (this.introBgmTimer !== null) {
      window.clearInterval(this.introBgmTimer);
      this.introBgmTimer = null;
    }
  }

  private startIntroBgmLoop(): void {
    if (this.introBgmTimer !== null || !this.ctx || this.muted) return;
    this.introBgmStep = 0;
    const bassSeq = [73.42, 73.42, 87.31, 98.0, 73.42, 73.42, 110.0, 98.0];
    const arpSeq = [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 349.23];
    const tick = () => {
      if (!this.introBgmDesired || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const s = this.introBgmStep % 8;
      // Energetic cinematic intro pulse
      this.playSynthTone(bassSeq[s], 0.21, 'sawtooth', 0.048, 420);
      this.playSynthTone(arpSeq[s], 0.18, 'triangle', 0.038, 1950);
      if (s % 2 === 0) {
        this.playSubPunch(this.ctx.currentTime, 125, 42, 0.14, 0.12);
      }
      if (s % 4 === 2) {
        this.playFilteredNoise(this.ctx.currentTime, 0.04, 'highpass', 5200, 2600, 0.8, 0.032);
      }
      this.introBgmStep++;
    };
    tick();
    this.introBgmTimer = window.setInterval(tick, 230);
  }

  public setIntroBgm(active: boolean): void {
    this.introBgmDesired = active;
    if (!active) {
      this.stopIntroBgmLoop();
      return;
    }
    this.stopLobbyBgmLoop();
    this.lobbyBgmDesired = false;
    this.unlock();
    if (!this.muted) {
      this.startIntroBgmLoop();
    }
  }

  private stopLobbyBgmLoop(): void {
    if (this.lobbyBgmTimer !== null) {
      window.clearInterval(this.lobbyBgmTimer);
      this.lobbyBgmTimer = null;
    }
  }

  private startLobbyBgmLoop(): void {
    if (this.lobbyBgmTimer !== null || !this.ctx || this.muted) return;
    this.lobbyBgmStep = 0;
    // Heroic upbeat D minor / F major tactical lobby loop (16 eighth-note steps)
    const bassSeq = [
      73.42, 0, 73.42, 0, 87.31, 0, 87.31, 0,
      98.0, 0, 98.0, 0, 82.41, 0, 65.41, 0,
    ];
    const leadSeq = [
      293.66, 0, 349.23, 440.0, 523.25, 0, 440.0, 349.23,
      392.0, 0, 440.0, 523.25, 587.33, 523.25, 440.0, 0,
    ];
    const padChords = [
      [146.83, 220.0, 293.66],
      [174.61, 220.0, 349.23],
      [196.0, 246.94, 392.0],
      [164.81, 220.0, 329.63],
    ];
    const tick = () => {
      if (!this.lobbyBgmDesired || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const s = this.lobbyBgmStep % 16;
      const bass = bassSeq[s];
      if (bass > 0) {
        this.playSynthTone(bass, 0.34, 'triangle', 0.055, 520);
      }
      const lead = leadSeq[s];
      if (lead > 0) {
        this.playSynthTone(lead, 0.24, 'sine', 0.032, 2200);
      }
      if (s % 4 === 0) {
        const chord = padChords[Math.floor(s / 4)];
        chord.forEach((f) => this.playSynthTone(f, 0.88, 'triangle', 0.015, 980));
        this.playSubPunch(this.ctx.currentTime, 108, 40, 0.13, 0.075);
      } else if (s % 2 === 1) {
        this.playFilteredNoise(this.ctx.currentTime, 0.028, 'highpass', 5600, 3000, 0.9, 0.016);
      }
      this.lobbyBgmStep++;
    };
    tick();
    this.lobbyBgmTimer = window.setInterval(tick, 265);
  }

  public setLobbyBgm(active: boolean): void {
    this.lobbyBgmDesired = active;
    if (!active) {
      this.stopLobbyBgmLoop();
      return;
    }
    this.stopIntroBgmLoop();
    this.introBgmDesired = false;
    if (this.ctx && !this.muted) {
      this.startLobbyBgmLoop();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 1.1);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private playFilteredNoise(
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    gainPeak: number
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    }
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime, Math.random() * 0.25, duration + 0.03);
    src.stop(startTime + duration + 0.04);
  }

  private playMechanicalClack(startTime: number, freq: number, amp: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.48, startTime + 0.032);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 1.4, startTime);
    bp.Q.value = 3.2;
    gain.gain.setValueAtTime(Math.max(0.0008, amp), startTime);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.038);
    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.045);
  }

  public playShot(weaponId: WeaponId, volume = 1): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const v = Math.max(0.05, Math.min(1.2, volume));
    const p = 0.94 + Math.random() * 0.12;

    if (weaponId === 'mp40') {
      // Crisp 9mm rapid SMG snap + light brass bolt clack
      this.playFilteredNoise(now, 0.032, 'highpass', 2400 * p, 900, 0.7, 0.24 * v);
      this.playFilteredNoise(now, 0.095, 'bandpass', 1550 * p, 360, 1.0, 0.22 * v);
      this.playMechanicalClack(now + 0.032, 1680 * p, 0.045 * v);
      this.playSubPunch(now, 215 * p, 58, 0.075, 0.24 * v);
    } else if (weaponId === 'ak47') {
      // Punchy 7.62mm rifle bark + supersonic whip + open-air echo reflection
      this.playFilteredNoise(now, 0.04, 'highpass', 2600 * p, 720, 0.65, 0.30 * v);
      this.playFilteredNoise(now, 0.17, 'lowpass', 2400 * p, 240, 0.85, 0.32 * v);
      this.playFilteredNoise(now + 0.095, 0.24, 'lowpass', 880 * p, 210, 0.7, 0.09 * v);
      this.playMechanicalClack(now + 0.048, 1320 * p, 0.05 * v);
      this.playSubPunch(now, 150 * p, 40, 0.12, 0.34 * v);
    } else if (weaponId === 'm1887') {
      // Thunderous deep double-barrel shotgun blast + outdoor echo + lever/shell clack
      this.playFilteredNoise(now, 0.055, 'highpass', 1900 * p, 420, 0.5, 0.34 * v);
      this.playFilteredNoise(now, 0.32, 'lowpass', 1950 * p, 140, 0.75, 0.42 * v);
      this.playFilteredNoise(now + 0.11, 0.38, 'lowpass', 720 * p, 150, 0.6, 0.14 * v);
      this.playMechanicalClack(now + 0.19, 860 * p, 0.055 * v);
      this.playSubPunch(now, 118 * p, 32, 0.19, 0.44 * v);
    } else if (weaponId === 'ump') {
      // Thumpy .45 ACP tactical SMG punch + crisp bolt
      this.playFilteredNoise(now, 0.036, 'highpass', 2000 * p, 700, 0.65, 0.25 * v);
      this.playFilteredNoise(now, 0.115, 'lowpass', 1800 * p, 260, 0.9, 0.27 * v);
      this.playMechanicalClack(now + 0.038, 1460 * p, 0.048 * v);
      this.playSubPunch(now, 185 * p, 48, 0.09, 0.28 * v);
    } else if (weaponId === 'mp5') {
      // Tight silenced-style 9mm roller-delayed crack
      this.playFilteredNoise(now, 0.028, 'bandpass', 2200 * p, 850, 1.2, 0.22 * v);
      this.playFilteredNoise(now, 0.082, 'lowpass', 1650 * p, 340, 0.8, 0.19 * v);
      this.playMechanicalClack(now + 0.026, 1820 * p, 0.04 * v);
      this.playSubPunch(now, 230 * p, 64, 0.068, 0.22 * v);
    } else if (weaponId === 'scar') {
      // Smooth modern 5.56mm rifle snap + subtle tail
      this.playFilteredNoise(now, 0.038, 'highpass', 2800 * p, 780, 0.6, 0.28 * v);
      this.playFilteredNoise(now, 0.145, 'lowpass', 2600 * p, 280, 0.8, 0.28 * v);
      this.playFilteredNoise(now + 0.085, 0.21, 'lowpass', 940 * p, 220, 0.65, 0.08 * v);
      this.playMechanicalClack(now + 0.042, 1520 * p, 0.048 * v);
      this.playSubPunch(now, 168 * p, 46, 0.105, 0.30 * v);
    } else if (weaponId === 'm1014') {
      // Semi-auto 12-gauge combat shotgun thump + rapid shell cycle
      this.playFilteredNoise(now, 0.048, 'highpass', 1750 * p, 380, 0.5, 0.32 * v);
      this.playFilteredNoise(now, 0.28, 'lowpass', 1800 * p, 150, 0.72, 0.39 * v);
      this.playFilteredNoise(now + 0.1, 0.32, 'lowpass', 700 * p, 150, 0.6, 0.12 * v);
      this.playMechanicalClack(now + 0.14, 980 * p, 0.05 * v);
      this.playSubPunch(now, 128 * p, 36, 0.165, 0.40 * v);
    } else {
      // AWM massive supersonic sniper crack + echoing valley tail + bolt action cycle
      this.playFilteredNoise(now, 0.048, 'highpass', 3800 * p, 680, 0.6, 0.38 * v);
      this.playFilteredNoise(now, 0.46, 'lowpass', 3200 * p, 160, 0.8, 0.42 * v);
      this.playFilteredNoise(now + 0.14, 0.58, 'lowpass', 960 * p, 140, 0.65, 0.16 * v);
      this.playFilteredNoise(now + 0.31, 0.45, 'lowpass', 540 * p, 110, 0.6, 0.08 * v);
      this.playSubPunch(now, 132 * p, 34, 0.22, 0.46 * v);
      this.playMechanicalClack(now + 0.46, 1120 * p, 0.06 * v);
      this.playMechanicalClack(now + 0.58, 1480 * p, 0.05 * v);
    }
  }

  private playSubPunch(now: number, startHz: number, endHz: number, dur: number, amp: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), now + dur);
    gain.gain.setValueAtTime(Math.max(0.001, amp), now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playBuy(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [660, 880, 1175].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playRoundGo(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playHit(isHeadshot: boolean, isKill: boolean): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isHeadshot ? 'sine' : 'triangle';
    const base = isHeadshot ? 1180 : 620;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 1760 : 320, now + 0.065);
    gain.gain.setValueAtTime(isHeadshot ? 0.2 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeadshot ? 0.13 : 0.07));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isHeadshot ? 0.14 : 0.08));

    if (isKill) {
      const kOsc = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(880, now + 0.04);
      kOsc.frequency.setValueAtTime(1320, now + 0.1);
      kGain.gain.setValueAtTime(0.18, now + 0.04);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      kOsc.connect(kGain);
      kGain.connect(this.ctx.destination);
      kOsc.start(now + 0.04);
      kOsc.stop(now + 0.3);
    }
  }

  public playGlooDeploy(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.26);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(850, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playPickup(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playReload(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.setValueAtTime(510, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playHeal(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554, 659].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.1, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.27);
    });
  }

  public playHurt(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSniperTelegraph(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.22);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playVictory(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.78);
    });
  }

  public playDefeat(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [330, 277.18, 220].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 600;
      const t = now + idx * 0.16;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playZonePing(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playSkillActivate(kind: 'flash' | 'medic' | 'iron' | 'hawkeye' | 'chrono' | 'phantom'): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs =
      kind === 'flash'
        ? [520, 780, 1040]
        : kind === 'medic'
          ? [392, 493.88, 659.25]
          : kind === 'iron'
            ? [180, 260, 320]
            : kind === 'chrono'
              ? [330, 495, 740, 990]
              : kind === 'phantom'
                ? [260, 390, 585]
                : [640, 860, 1180];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'iron' || kind === 'chrono' ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playIntroSting(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Deep cinematic sub drop
    this.playSubPunch(now, 145, 36, 0.85, 0.34);
    // Airy tactical whoosh sweep
    this.playFilteredNoise(now, 0.9, 'bandpass', 240, 2200, 1.4, 0.14);
    // Heroic rising brass-like chord (D3 - A3 - D4 - F#4)
    const chord = [146.83, 220.0, 293.66, 369.99];
    chord.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now + idx * 0.08);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.55 + idx * 0.08);
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.4);
    });
    // High metallic sparkle
    this.playMechanicalClack(now + 0.42, 2240, 0.05);
  }

  public setPlaneAmbience(active: boolean, view: 'cabin' | 'exterior' = 'cabin'): void {
    this.planeDesired = { active, view };
    if (!active || this.muted || !this.ctx || !this.noiseBuffer) {
      try { this.planeOscA?.stop(); } catch { /* noop */ }
      try { this.planeOscB?.stop(); } catch { /* noop */ }
      try { this.planeNoise?.stop(); } catch { /* noop */ }
      this.planeOscA?.disconnect();
      this.planeOscB?.disconnect();
      this.planeNoise?.disconnect();
      this.planeFilter?.disconnect();
      this.planeGain?.disconnect();
      this.planeOscA = null;
      this.planeOscB = null;
      this.planeNoise = null;
      this.planeFilter = null;
      this.planeGain = null;
      return;
    }

    const now = this.ctx.currentTime;
    const isExt = view === 'exterior';
    const targetCutoff = isExt ? 460 : 240;
    const targetGain = isExt ? 0.038 : 0.022;

    if (!this.planeGain || !this.planeFilter) {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.45);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(targetCutoff, now);
      filter.Q.value = 1.2;

      const oscA = this.ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(56, now);

      const oscB = this.ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(112.5, now);

      const oscGain = this.ctx.createGain();
      oscGain.gain.value = 0.24;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.value = 0.85;

      oscA.connect(oscGain);
      oscB.connect(oscGain);
      oscGain.connect(filter);
      noise.connect(noiseGain);
      noiseGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      oscA.start(now);
      oscB.start(now);
      noise.start(now);

      this.planeOscA = oscA;
      this.planeOscB = oscB;
      this.planeNoise = noise;
      this.planeFilter = filter;
      this.planeGain = gain;
    } else {
      this.planeFilter.frequency.setTargetAtTime(targetCutoff, now, 0.2);
      this.planeGain.gain.setTargetAtTime(targetGain, now, 0.2);
    }
  }

  public playParachuteDeploy(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Soft canopy pop + gentle wind whoosh
    this.playSubPunch(now, 165, 42, 0.18, 0.14);
    this.playFilteredNoise(now, 0.34, 'bandpass', 400, 1200, 0.9, 0.11);
    this.playFilteredNoise(now + 0.07, 0.44, 'lowpass', 780, 240, 0.8, 0.08);
  }

  public setParachuteWind(active: boolean, altRatio = 1): void {
    const clampedAlt = Math.max(0, Math.min(1, altRatio));
    this.windDesired = { active, altRatio: clampedAlt };
    if (!active || this.muted || !this.ctx || !this.noiseBuffer) {
      try { this.windNoise?.stop(); } catch { /* noop */ }
      this.windNoise?.disconnect();
      this.windFilter?.disconnect();
      this.windGain?.disconnect();
      this.windNoise = null;
      this.windFilter = null;
      this.windGain = null;
      return;
    }

    const now = this.ctx.currentTime;
    const freq = 340 + clampedAlt * 620;
    const targetGain = 0.015 + clampedAlt * 0.028;

    if (!this.windGain || !this.windFilter) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.25);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);

      this.windNoise = noise;
      this.windFilter = filter;
      this.windGain = gain;
    } else {
      this.windFilter.frequency.setTargetAtTime(freq, now, 0.12);
      this.windGain.gain.setTargetAtTime(targetGain, now, 0.12);
    }
  }

  public playSpinTick(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playMechanicalClack(now, 1450 + Math.random() * 240, 0.055);
  }

  public playSpinWin(isJackpot: boolean): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = isJackpot
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isJackpot ? 'triangle' : 'sine';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(isJackpot ? 0.16 : 0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (isJackpot ? 0.55 : 0.3));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + (isJackpot ? 0.58 : 0.32));
    });
  }
}
