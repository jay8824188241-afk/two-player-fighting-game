// Synthesised sound effects with WebAudio: no audio files, no network.
// The context is created on the first user gesture; before that every call
// is a silent no-op, so screenshot mode stays quiet.

let ctx = null;
let master = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // Sound is garnish: a failed context never stops the game.
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* ignore */ }
}

function noise(dur, vol, lowpass) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  } catch { /* ignore */ }
}

export const sfx = {
  light() { noise(0.08, 0.7, 1800); tone(190, 0.09, 'square', 0.25, 90); },
  heavy() { noise(0.14, 0.9, 1200); tone(120, 0.16, 'square', 0.35, 55); },
  block() { tone(420, 0.06, 'triangle', 0.3, 300); },
  jump() { noise(0.12, 0.25, 3000); },
  special() { tone(520, 0.28, 'sawtooth', 0.22, 1400); noise(0.2, 0.3, 4000); },
  ko() { noise(0.5, 1.0, 700); tone(70, 0.5, 'sine', 0.5, 30); },
  bell() { tone(880, 0.5, 'sine', 0.3); tone(1318, 0.4, 'sine', 0.18); },
  click() { tone(660, 0.05, 'triangle', 0.25); },
};
