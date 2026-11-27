// Tiny WebAudio synth: every sound is generated, no audio files, no network.
// All calls are guarded so a headless or muted browser never breaks the game.
let ctx = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* ignore */
  }
}

export function setMuted(m) {
  muted = m;
}
export function isMuted() {
  return muted;
}

/** The turkey's gobble: a fast descending burst of square blips. */
export function sfxGobble() {
  [620, 520, 430, 340].forEach((f, i) => setTimeout(() => tone(f, 0.09, 'square', 0.07), i * 70));
}
/** Corn picked up. */
export function sfxPickup() {
  tone(880, 0.08, 'sine', 0.1);
  setTimeout(() => tone(1320, 0.1, 'sine', 0.09), 60);
}
/** Dash whoosh. */
export function sfxDash() {
  tone(300, 0.16, 'sawtooth', 0.05, 900);
}
/** Corn decoy tossed. */
export function sfxToss() {
  tone(500, 0.1, 'triangle', 0.09, 240);
}
/** Farmer spots the turkey: a sharp alarm. */
export function sfxSpotted() {
  tone(220, 0.14, 'square', 0.11, 440);
  setTimeout(() => tone(440, 0.14, 'square', 0.11, 220), 130);
}
/** Caught / burned / knifed: a low thud sting. */
export function sfxCaught() {
  tone(160, 0.35, 'sawtooth', 0.14, 55);
  setTimeout(() => tone(110, 0.4, 'square', 0.1, 40), 120);
}
/** Stage cleared: a bright little arpeggio. */
export function sfxStageClear() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.11), i * 90));
}
/** Escaped for good: the Thanksgiving freedom jingle. */
export function sfxEscaped() {
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.11), i * 110));
}
