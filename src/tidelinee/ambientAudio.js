import { MUSIC_PLAYLIST } from './musicPlaylist.js';

// Zero-asset synthesized Web Audio ocean surf + ambient music mini-player
// Supports seamless local MP3 playback when tracks in musicPlaylist.js define `src`.

export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;

    this.oceanVolume = 0.65;
    const isTouch = typeof window !== 'undefined'
      && (window.matchMedia?.('(pointer: coarse)')?.matches || ('ontouchstart' in window));
    this.musicVolume = isTouch ? 0.20 : 0.32;
    this.musicPlaying = true;
    this.trackIndex = 0;

    this.masterGain = null;
    this.oceanBus = null;
    this.musicBus = null;
    this.surfFilter = null;
    this.surfGain = null;

    this.synthPadOscs = [];
    this.chimeTimer = null;
    this.seaGlassTimer = null;
    this.seaGlassUnlocked = false;
    this.musicEl = null;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 1.0 : 0.0;
    this.masterGain.connect(this.ctx.destination);

    this.oceanBus = this.ctx.createGain();
    this.oceanBus.gain.value = this.oceanVolume;
    this.oceanBus.connect(this.masterGain);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicPlaying ? this.musicVolume : 0.0;
    this.musicBus.connect(this.masterGain);

    // 4-second seamless pink/brown noise buffer for ocean surf
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
    }
    const fadeSamples = Math.floor(sampleRate * 0.15);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    this.surfFilter = this.ctx.createBiquadFilter();
    this.surfFilter.type = 'lowpass';
    this.surfFilter.frequency.value = 520;
    this.surfFilter.Q.value = 0.7;

    this.surfGain = this.ctx.createGain();
    this.surfGain.gain.value = 0.25;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoFilterGain = this.ctx.createGain();
    lfoFilterGain.gain.value = 260;
    lfo.connect(lfoFilterGain);
    lfoFilterGain.connect(this.surfFilter.frequency);

    const lfoAmpGain = this.ctx.createGain();
    lfoAmpGain.gain.value = 0.08;
    lfo.connect(lfoAmpGain);
    lfoAmpGain.connect(this.surfGain.gain);

    src.connect(this.surfFilter);
    this.surfFilter.connect(this.surfGain);
    this.surfGain.connect(this.oceanBus);

    src.start();
    lfo.start();

    this.unlocked = true;
    this._startTrack(MUSIC_PLAYLIST[this.trackIndex]);
  }

  _stopCurrentMusic() {
    for (const o of this.synthPadOscs) {
      try { o.stop(); } catch { /* ignore */ }
    }
    this.synthPadOscs = [];
    if (this.chimeTimer) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl = null;
    }
  }

  _startTrack(track) {
    if (!this.unlocked || !this.ctx || !track) return;
    this._stopCurrentMusic();

    if (track.src) {
      this.musicEl = new Audio(track.src);
      this.musicEl.loop = true;
      this.musicEl.volume = this.musicVolume;
      this.musicEl.muted = !this.enabled || !this.musicPlaying;
      this.musicEl.play().catch(() => {});
      return;
    }

    // Built-in warm Web Audio ambient synth presets
    const freqs = track.preset === 'chimes'
      ? [220.0, 277.18, 329.63, 440.0] // Warm A-major9 pad
      : [146.83, 220.0, 293.66, 329.63]; // Arabian Sea Drift Dsus2 pad

    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = track.preset === 'chimes' ? 620 : 420;
    padFilter.connect(this.musicBus);

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = 0.045;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
      this.synthPadOscs.push(osc);
    });

    if (track.preset === 'chimes') {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0];
      this.chimeTimer = setInterval(() => {
        if (!this.enabled || !this.musicPlaying || !this.ctx) return;
        const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
        this._playSoftNote(note, 0.04, 2.2, this.musicBus);
      }, 3200);
    }
  }

  _playSoftNote(freq, peak = 0.08, dur = 1.1, dest = this.masterGain) {
    if (!this.ctx || !dest) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  getCurrentTrack() {
    return MUSIC_PLAYLIST[this.trackIndex];
  }

  toggleMusic() {
    this.unlock();
    this.musicPlaying = !this.musicPlaying;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicPlaying ? this.musicVolume : 0, this.ctx.currentTime, 0.12);
    }
    if (this.musicEl) this.musicEl.muted = !this.enabled || !this.musicPlaying;
    return this.musicPlaying;
  }

  nextTrack() {
    this.unlock();
    this.trackIndex = (this.trackIndex + 1) % MUSIC_PLAYLIST.length;
    this.musicPlaying = true;
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.1);
    }
    this._startTrack(MUSIC_PLAYLIST[this.trackIndex]);
    return MUSIC_PLAYLIST[this.trackIndex];
  }

  setMusicVolume(v) {
    this.musicVolume = v;
    if (this.musicBus && this.ctx && this.musicPlaying) {
      this.musicBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08);
    }
    if (this.musicEl) this.musicEl.volume = v;
  }

  setOceanVolume(v) {
    this.oceanVolume = v;
    if (this.oceanBus && this.ctx) {
      this.oceanBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08);
    }
  }

  setEnabled(val) {
    this.enabled = val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(val ? 1.0 : 0.0, this.ctx.currentTime, 0.12);
    }
    if (this.musicEl) this.musicEl.muted = !val || !this.musicPlaying;
  }

  update(distToShore, isUnderwater) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const prox = Math.max(0.18, 1 - Math.min(distToShore, 55) / 65);
    const targetGain = isUnderwater ? 0.16 : 0.12 + 0.28 * prox;
    const targetFreq = isUnderwater ? 210 : 380 + 340 * prox;
    this.surfGain.gain.setTargetAtTime(targetGain, now, 0.25);
    this.surfFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
  }

  playChime() {
    if (!this.enabled) return;
    this.unlock();
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      setTimeout(() => this._playSoftNote(f, 0.08, 0.85, this.masterGain), idx * 65);
    });
  }

  playFinaleChord() {
    if (!this.enabled) return;
    this.unlock();
    [392.0, 493.88, 587.33, 739.99, 987.77].forEach((f, idx) => {
      setTimeout(() => this._playSoftNote(f, 0.075, 2.4, this.masterGain), idx * 90);
    });
  }

  playBreathChime() {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(587.33, 0.045, 1.8, this.masterGain);
    setTimeout(() => this._playSoftNote(880.0, 0.035, 2.0, this.masterGain), 140);
  }

  playSplash(pitchBoost = 0) {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(740 + pitchBoost * 85, 0.055, 0.22, this.masterGain);
  }

  playFishingCast() {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(420, 0.04, 0.14, this.masterGain);
  }

  playFishingBite() {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(660, 0.075, 0.18, this.masterGain);
    setTimeout(() => this._playSoftNote(880, 0.075, 0.22, this.masterGain), 85);
  }

  playFishingHook() {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(523.25, 0.065, 0.16, this.masterGain);
    setTimeout(() => this._playSoftNote(783.99, 0.06, 0.22, this.masterGain), 65);
  }

  playReelTick() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this._playSoftNote(960, 0.018, 0.035, this.masterGain);
  }

  playReleaseSplash() {
    if (!this.enabled) return;
    this.unlock();
    this._playSoftNote(360, 0.065, 0.16, this.masterGain);
    setTimeout(() => this._playSoftNote(587.33, 0.05, 0.45, this.masterGain), 80);
    setTimeout(() => this._playSoftNote(880.0, 0.04, 0.55, this.masterGain), 160);
  }

  playSeaGlassPing(proximity = 0.5) {
    if (!this.enabled) return;
    this.unlock();
    const peak = 0.015 + 0.065 * Math.min(1, Math.max(0, proximity));
    this._playSoftNote(1046.5, peak, 1.2, this.masterGain);
    setTimeout(() => this._playSoftNote(1318.5, peak * 0.75, 1.1, this.masterGain), 90);
  }

  playSeaGlassSparkle() {
    if (!this.enabled) return;
    this.unlock();
    [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      setTimeout(() => this._playSoftNote(f, 0.07, 1.3, this.masterGain), i * 65);
    });
  }

  enableSeaGlassChimes(on = true) {
    this.seaGlassUnlocked = on;
    if (this.seaGlassTimer) {
      clearInterval(this.seaGlassTimer);
      this.seaGlassTimer = null;
    }
    if (!on) return;
    this.unlock();
    const crystal = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    this.seaGlassTimer = setInterval(() => {
      if (!this.enabled || !this.musicPlaying || !this.ctx) return;
      const n1 = crystal[Math.floor(Math.random() * crystal.length)];
      this._playSoftNote(n1, 0.032, 2.1, this.musicBus);
      if (Math.random() > 0.45) {
        const n2 = crystal[Math.floor(Math.random() * crystal.length)];
        setTimeout(() => this._playSoftNote(n2, 0.025, 1.9, this.musicBus), 220);
      }
    }, 4200);
  }

  // eslint-disable-next-line no-unused-vars
  playFootstep(surface) {}

  setMusicTrack(url) {
    if (!url) return;
    this.unlock();
    this._stopCurrentMusic();
    this.musicEl = new Audio(url);
    this.musicEl.loop = true;
    this.musicEl.volume = this.musicVolume;
    this.musicEl.muted = !this.enabled || !this.musicPlaying;
    this.musicEl.play().catch(() => {});
  }
}
