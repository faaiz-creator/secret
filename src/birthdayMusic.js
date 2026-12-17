/**
 * Lightweight Web Audio "Happy Birthday" music-box synthesizer.
 * Zero external audio files, zero network lag, works offline on iOS & Android.
 */

const NOTE_FREQ = {
  C3: 130.81,
  F3: 174.61,
  G3: 196.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// Beat = 0.50s (gentle music-box tempo ~120 BPM)
const BEAT = 0.5;

// [melodyNote, durationBeats, optionalChordNotes]
const HAPPY_BIRTHDAY_SCORE = [
  // "Happy birthday to you"
  ['G4', 0.72, null],
  ['G4', 0.28, null],
  ['A4', 1.0, ['C3', 'E4']],
  ['G4', 1.0, null],
  ['C5', 1.0, ['G3', 'E4']],
  ['B4', 2.0, ['G3', 'D4']],

  // "Happy birthday to you"
  ['G4', 0.72, null],
  ['G4', 0.28, null],
  ['A4', 1.0, ['G3', 'F4']],
  ['G4', 1.0, null],
  ['D5', 1.0, ['G3', 'B4']],
  ['C5', 2.0, ['C3', 'E4', 'G4']],

  // "Happy birthday dear Dr. Malak"
  ['G4', 0.72, null],
  ['G4', 0.28, null],
  ['G5', 1.0, ['C3', 'E4']],
  ['E5', 1.0, null],
  ['C5', 1.0, ['F3', 'A4']],
  ['B4', 1.0, null],
  ['A4', 2.0, ['F3', 'C4']],

  // "Happy birthday to you"
  ['F5', 0.72, null],
  ['F5', 0.28, null],
  ['E5', 1.0, ['C3', 'G4']],
  ['C5', 1.0, ['G3', 'E4']],
  ['D5', 1.0, ['G3', 'B4']],
  ['C5', 2.6, ['C3', 'E4', 'G4']],
];

class BirthdayMusicPlayer {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.loopTimer = null;
    this.scheduledOscs = new Set();
    this.onStateChange = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 2600;
      this.filter.Q.value = 0.7;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.isMuted ? 0 : 0.24;

      this.filter.connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  playTone(freq, startTime, durationSec, isChord = false) {
    if (!this.ctx || !this.filter) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isChord ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const peak = isChord ? 0.085 : 0.34;
    const release = Math.max(0.35, durationSec * (isChord ? 1.5 : 1.15));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + release);

    osc.connect(gain);
    gain.connect(this.filter);

    this.scheduledOscs.add(osc);
    osc.onended = () => {
      this.scheduledOscs.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + release + 0.05);

    // Subtle music-box bell shimmer on melody notes
    if (!isChord) {
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, startTime);
      bellGain.gain.setValueAtTime(0.0001, startTime);
      bellGain.gain.exponentialRampToValueAtTime(0.06, startTime + 0.01);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22);
      bell.connect(bellGain);
      bellGain.connect(this.filter);
      this.scheduledOscs.add(bell);
      bell.onended = () => {
        this.scheduledOscs.delete(bell);
        bell.disconnect();
        bellGain.disconnect();
      };
      bell.start(startTime);
      bell.stop(startTime + 0.26);
    }
  }

  schedulePhrase() {
    if (!this.ctx || !this.isPlaying) return;

    let cursor = this.ctx.currentTime + 0.06;
    for (const [note, beats, chord] of HAPPY_BIRTHDAY_SCORE) {
      const dur = beats * BEAT;
      const freq = NOTE_FREQ[note];
      if (freq) {
        this.playTone(freq, cursor, dur, false);
      }
      if (chord) {
        for (const cNote of chord) {
          const cFreq = NOTE_FREQ[cNote];
          if (cFreq) this.playTone(cFreq, cursor, dur * 1.3, true);
        }
      }
      cursor += dur;
    }

    const totalMs = (cursor - this.ctx.currentTime) * 1000 + 1800;
    clearTimeout(this.loopTimer);
    this.loopTimer = setTimeout(() => {
      if (this.isPlaying && !this.isMuted) {
        this.schedulePhrase();
      }
    }, totalMs);
  }

  clearScheduled() {
    clearTimeout(this.loopTimer);
    this.loopTimer = null;
    for (const osc of this.scheduledOscs) {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    }
    this.scheduledOscs.clear();
  }

  async start() {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (ctx.state !== 'running') return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this.isMuted = false;
    if (this.master) {
      this.master.gain.setTargetAtTime(0.24, ctx.currentTime, 0.08);
    }
    this.schedulePhrase();
    this.onStateChange?.({ playing: true, muted: false });
    return true;
  }

  setMuted(mute) {
    this.isMuted = mute;
    if (mute) {
      this.isPlaying = false;
      this.clearScheduled();
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      this.onStateChange?.({ playing: false, muted: true });
    } else {
      this.start();
    }
  }

  toggle() {
    if (this.isPlaying && !this.isMuted) {
      this.setMuted(true);
    } else {
      this.setMuted(false);
    }
  }

  pauseTemporary() {
    if (!this.isPlaying) return;
    this.clearScheduled();
    this.isPlaying = false;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeIfActive() {
    if (!this.isMuted && !this.isPlaying && this.ctx) {
      this.start();
    }
  }
}

export const birthdayMusic = new BirthdayMusicPlayer();
