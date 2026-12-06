// audio.js — every sound in the game is synthesized with WebAudio.
// No audio files, no network: a few oscillators and a noise buffer cover
// clicks, pickups, pouring, a struck match and the win chord.

let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** Create the context on first user gesture; browsers block it before then. */
function ensureContext() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  } catch {
    return null;
  }
  return audioCtx;
}

function tone(freq, startAt, duration, type, gainValue) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + duration + 0.05);
}

function noise(startAt, duration, gainValue, filterFreq) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + startAt);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime + startAt);
}

/** Play one named effect. Unknown names are silent, never an error. */
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'click':
      tone(620, 0, 0.07, 'sine', 0.12);
      break;
    case 'talk':
      tone(440, 0, 0.08, 'triangle', 0.1);
      tone(554, 0.09, 0.08, 'triangle', 0.1);
      break;
    case 'pickup':
      tone(523, 0, 0.1, 'sine', 0.14);
      tone(659, 0.09, 0.1, 'sine', 0.14);
      tone(784, 0.18, 0.16, 'sine', 0.14);
      break;
    case 'pour':
      noise(0, 0.7, 0.16, 900);
      tone(300, 0.1, 0.5, 'sine', 0.05);
      break;
    case 'strike':
      noise(0, 0.12, 0.2, 3200);
      tone(880, 0.05, 0.25, 'sawtooth', 0.06);
      tone(1318, 0.12, 0.3, 'sine', 0.08);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.14, 0.5, 'triangle', 0.16));
      break;
    case 'lose':
      [392, 330, 262].forEach((freq, i) => tone(freq, i * 0.2, 0.4, 'sine', 0.14));
      break;
    default:
      break;
  }
}

/** A soft tick while the typewriter reveals dialogue text. */
export function playTypeTick() {
  tone(980, 0, 0.02, 'square', 0.02);
}
