// Zero-asset Chinese pentatonic 8-bit Web Audio synthesizer

class PentatonicAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _note(freq, startOffset, duration, type = 'square', gainPeak = 0.08) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playClick() {
    this._note(523.25, 0, 0.06, 'triangle', 0.06); // C5
  }

  playInvalid() {
    this._note(220, 0, 0.09, 'sawtooth', 0.045);
    this._note(196, 0.08, 0.11, 'sawtooth', 0.04);
  }

  playBiomeUnlock() {
    // D pentatonic ascending chime: D5, E5, G5, A5, D6
    const notes = [587.33, 659.25, 783.99, 880, 1174.66];
    notes.forEach((f, idx) => {
      this._note(f, idx * 0.075, 0.22, 'triangle', 0.065);
    });
  }

  playDragonSummon(points) {
    if (points <= 0) {
      this._note(293.66, 0, 0.14, 'triangle', 0.06);
      this._note(220.0, 0.12, 0.24, 'triangle', 0.05);
      return;
    }
    if (points === 10) {
      this._note(440, 0, 0.1, 'triangle', 0.07);
      this._note(523.25, 0.09, 0.18, 'triangle', 0.07);
      return;
    }
    if (points === 30) {
      [440, 523.25, 659.25].forEach((f, i) => this._note(f, i * 0.08, 0.18, 'triangle', 0.07));
      return;
    }
    if (points === 60) {
      [523.25, 659.25, 783.99, 880].forEach((f, i) => this._note(f, i * 0.075, 0.22, 'square', 0.05));
      return;
    }
    if (points === 85) {
      [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((f, i) =>
        this._note(f, i * 0.07, 0.24, 'square', 0.055)
      );
      return;
    }
    // 100 pts Huanglong imperial fanfare
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((f, i) => {
      this._note(f, i * 0.065, 0.28, 'square', 0.06);
      this._note(f * 0.5, i * 0.065, 0.28, 'triangle', 0.05);
    });
  }
}

export const soundFX = new PentatonicAudio();
