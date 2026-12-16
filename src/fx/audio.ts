/** Synthesised sound effects (no audio files). */
import { storage } from '../core/storage';

let ac: AudioContext | null = null;
let muted = storage.get('mute', false);
export const sound = {
  get muted() { return muted; },
  setMuted(m: boolean) { muted = m; storage.set('mute', m); },
  /** call from a user gesture to unlock audio on mobile */
  unlock() { ctx(); },
};
function ctx(): AudioContext | null {
  if (muted) return null;
  try { if (!ac) ac = new (window.AudioContext || (window as any).webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }
  catch { ac = null; }
  return ac;
}
function tone(f: number, d: number, type: OscillatorType = 'sine', v = .15, t0 = 0, f2?: number) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .03);
}
function noise(d: number, v = .2, t0 = 0, type: BiquadFilterType = 'lowpass', f1 = 1100, f2?: number) {
  const a = ctx(); if (!a) return;
  const n = Math.max(1, a.sampleRate * d | 0), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), g = a.createGain(), fl = a.createBiquadFilter(), t = a.currentTime + t0;
  fl.type = type; fl.frequency.setValueAtTime(f1, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  s.buffer = b; g.gain.value = v; s.connect(fl).connect(g).connect(a.destination); s.start(t);
}
export const sfx = {
  tap() { tone(660, .04, 'triangle', .1); noise(.015, .15, 0, 'highpass', 3500); },
  click() { tone(260, .05, 'sine', .35, 0, 110); noise(.02, .2, 0, 'highpass', 4000); },
  lift() { tone(380, .08, 'triangle', .1, 0, 720); noise(.06, .08, 0, 'bandpass', 800, 2500); },
  snap(n = 0) { const p = 2 ** (n * 3 / 12); tone(200 * p, .1, 'sine', .6, 0, 60); noise(.03, .32, 0, 'highpass', 2800); tone(1320 * p, .07, 'triangle', .1, .012); },
  thump() { tone(130, .22, 'sine', .8, 0, 38); noise(.1, .45, 0, 'lowpass', 700); },
  ok(c = 0) { const up = 2 ** (Math.min(c, 7) / 12); [659, 784, 988, 1319].forEach((f, i) => { tone(f * up, .13, 'square', .06, .03 + i * .045); tone(f * up, .18, 'sine', .1, .03 + i * .045); }); tone(2637 * up, .3, 'sine', .04, .22); },
  bad() { tone(95, .32, 'sine', .7, 0, 55); tone(190, .16, 'triangle', .14, 0, 110); noise(.12, .35, 0, 'lowpass', 500); },
  whoosh() { noise(.25, .18, 0, 'bandpass', 400, 2600); },
  coin(i = 0) { tone(988 * 2 ** (i * 2 / 12), .08, 'square', .05); tone(1976 * 2 ** (i * 2 / 12), .06, 'sine', .05, .02); },
  boss() { tone(70, .7, 'sawtooth', .14, 0, 50); tone(105, .6, 'square', .05, .12, 80); noise(.4, .3, .05, 'lowpass', 400); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .22, 'square', .07, i * .09); tone(f / 2, .22, 'triangle', .09, i * .09); }); tone(1568, .6, 'triangle', .09, .5); },
  tick() { tone(1000, .03, 'triangle', .05); },
  page() { tone(520, .06, 'triangle', .08); tone(780, .08, 'triangle', .07, .05); },
};
