// Synthesized WebAudio cues — no audio assets. Created lazily on the first
// user gesture so browsers do not block the context.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  cast() { tone(520, 0.28, 'sine', 0.05, 180); },
  splash() { tone(300, 0.18, 'triangle', 0.09, 90); tone(720, 0.1, 'sine', 0.04, 420, 0.03); },
  nibble() { tone(880, 0.07, 'sine', 0.05); },
  bite() { tone(660, 0.12, 'square', 0.05, 990); tone(990, 0.16, 'square', 0.05, 1320, 0.1); },
  reel() { tone(240, 0.05, 'triangle', 0.025, 300); },
  snap() { tone(1400, 0.2, 'sawtooth', 0.07, 160); },
  caught(rare) {
    const base = rare ? 587 : 440;
    [0, 4, 7, 12].forEach((step, i) => {
      tone(base * Math.pow(2, step / 12), 0.22, 'triangle', 0.08, null, i * 0.09);
    });
  },
  escape() { tone(392, 0.3, 'sine', 0.06, 196); },
};
