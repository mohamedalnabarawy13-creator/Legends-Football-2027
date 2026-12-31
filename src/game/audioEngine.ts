import type { AudioVolumes, WhistlePattern } from './types';

// Pure procedural Web Audio engine + queued voice playback with spatial panning and priority ducking
class FootballAudioEngine {
  private ctx: AudioContext | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private musicGain: GainNode | null = null;
  private musicOsc: OscillatorNode | null = null;
  private volumes: AudioVolumes = {
    dialogue: 0.9,
    commentary: 0.85,
    crowd: 0.55,
    sfx: 0.85,
    music: 0.4,
  };
  private unlocked = false;
  private activeVoiceEl: HTMLAudioElement | null = null;
  private lastVoiceTime = 0;

  public setVolumes(volumes: AudioVolumes): void {
    this.volumes = { ...volumes };
    if (this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(0.11 * this.volumes.crowd, this.ctx.currentTime, 0.15);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0.03 * this.volumes.music, this.ctx.currentTime, 0.15);
    }
  }

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.unlocked = true;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Audio unavailable
    }
  }

  public startAmbientCrowd(): void {
    this.unlock();
    if (!this.ctx || this.crowdSource) return;

    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 4;
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-ish noise shaped like distant packed stadium murmur
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      const wave = 0.85 + 0.15 * Math.sin((i / sampleRate) * Math.PI * 0.5);
      data[i] = (b0 + b1 + b2 + white * 0.015) * wave;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.55;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.11 * this.volumes.crowd;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.crowdSource = src;
    this.crowdGain = gain;
  }

  public stopAmbientCrowd(): void {
    if (this.crowdSource) {
      try {
        this.crowdSource.stop();
      } catch {
        // ignore
      }
      this.crowdSource.disconnect();
      this.crowdSource = null;
      this.crowdGain = null;
    }
  }

  public swellCrowd(intensity: number = 1.0, durationSec: number = 2.4): void {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    const base = 0.11 * this.volumes.crowd;
    const peak = Math.min(0.45, base * (1.5 + intensity * 2.2));
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setValueAtTime(base, t);
    this.crowdGain.gain.linearRampToValueAtTime(peak, t + 0.25);
    this.crowdGain.gain.exponentialRampToValueAtTime(Math.max(0.001, base), t + durationSec);
  }

  public startMenuPulse(): void {
    this.unlock();
    if (!this.ctx || this.musicOsc) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 55;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.03 * this.volumes.music;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.musicOsc = osc;
    this.musicGain = gain;
  }

  public stopMenuPulse(): void {
    if (this.musicOsc) {
      try {
        this.musicOsc.stop();
      } catch {
        // ignore
      }
      this.musicOsc.disconnect();
      this.musicOsc = null;
      this.musicGain = null;
    }
  }

  public playKick(power: number = 0.7, pan: number = 0): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = 120 + power * 70;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28 * power * this.volumes.sfx, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playPostClang(): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;
    const freqs = [420, 680, 1180];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime((0.12 / (idx + 1)) * this.volumes.sfx, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playNetSwish(): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18 * this.volumes.sfx, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  public playCardSnap(isRed: boolean): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isRed ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isRed ? 310 : 520, t);
    osc.frequency.exponentialRampToValueAtTime(isRed ? 160 : 780, t + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16 * this.volumes.sfx, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playGoalCelebration(): void {
    this.swellCrowd(1.8, 4.0);
    this.playNetSwish();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;
    [330, 440, 554.37, 659.25].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.08);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.09 * this.volumes.sfx, t + i * 0.08 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.65);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.7);
    });
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06 * this.volumes.sfx, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  // Authentic dual-tone modulated pea-whistle synthesis for all 4 referee whistle patterns
  public playWhistle(pattern: WhistlePattern): void {
    this.unlock();
    if (!this.ctx || this.volumes.sfx <= 0.01) return;
    const now = this.ctx.currentTime;

    const triggerBlast = (offset: number, dur: number, baseHz: number) => {
      if (!this.ctx) return;
      const t0 = now + offset;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(baseHz, t0);
      osc2.frequency.setValueAtTime(baseHz * 1.072, t0);

      // Pea trill modulation
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 34;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.22 * this.volumes.sfx, t0 + 0.02);
      gain.gain.setValueAtTime(0.19 * this.volumes.sfx, t0 + Math.max(0.03, dur - 0.04));
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(t0);
      osc2.start(t0);
      lfo.start(t0);
      osc1.stop(t0 + dur + 0.02);
      osc2.stop(t0 + dur + 0.02);
      lfo.stop(t0 + dur + 0.02);
    };

    if (pattern === 'short') {
      triggerBlast(0, 0.24, 2760);
    } else if (pattern === 'double_short') {
      triggerBlast(0, 0.16, 2780);
      triggerBlast(0.24, 0.18, 2860);
    } else if (pattern === 'long') {
      triggerBlast(0, 0.68, 2710);
    } else {
      // Full-time sequence: short - short - long
      triggerBlast(0, 0.18, 2740);
      triggerBlast(0.26, 0.18, 2780);
      triggerBlast(0.54, 0.85, 2680);
    }
  }

  public playBase64Wav(base64: string, mimeType: string, isCommentary: boolean): void {
    const channelVol = isCommentary ? this.volumes.commentary : this.volumes.dialogue;
    if (channelVol <= 0.02) return;
    // Prevent overlapping voices
    const now = Date.now();
    if (now - this.lastVoiceTime < 900) return;
    this.lastVoiceTime = now;

    if (this.activeVoiceEl) {
      this.activeVoiceEl.pause();
      this.activeVoiceEl = null;
    }

    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    audio.volume = Math.max(0, Math.min(1, channelVol));
    // Duck crowd slightly while speaking
    if (this.ctx && this.crowdGain) {
      const t = this.ctx.currentTime;
      const base = 0.11 * this.volumes.crowd;
      this.crowdGain.gain.setTargetAtTime(base * 0.45, t, 0.08);
      audio.onended = () => {
        if (this.ctx && this.crowdGain) {
          this.crowdGain.gain.setTargetAtTime(0.11 * this.volumes.crowd, this.ctx.currentTime, 0.25);
        }
        this.activeVoiceEl = null;
      };
    }
    this.activeVoiceEl = audio;
    void audio.play().catch(() => {
      this.activeVoiceEl = null;
    });
  }

  public speakFallback(text: string, language: 'ar' | 'en', isCommentary: boolean): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const vol = isCommentary ? this.volumes.commentary : this.volumes.dialogue;
    if (vol <= 0.02) return;
    if (Date.now() - this.lastVoiceTime < 1400) return;
    this.lastVoiceTime = Date.now();

    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = language === 'ar' ? 'ar-EG' : 'en-US';
      utt.volume = vol;
      utt.rate = isCommentary ? 1.08 : 1.0;
      window.speechSynthesis.speak(utt);
    } catch {
      // ignore
    }
  }

  public triggerHaptic(ms: number = 20): void {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  }
}

export const audioEngine = new FootballAudioEngine();
