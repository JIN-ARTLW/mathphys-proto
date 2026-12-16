import { C } from '../ui/theme';
/** Slider-driven static figures: cos ωt (slope / period), work as area under F–x, the unit circle. */
import type { Viz } from '../content/schema';
import type { VizFactory } from './types';
import { surface } from './canvas';

type WaveSpec = Extract<Viz, { type: 'wave' }>;
type WorkSpec = Extract<Viz, { type: 'workArea' }>;
type CircleSpec = Extract<Viz, { type: 'circle' }>;
const KO = '700 13px "IBM Plex Sans KR",sans-serif';

export const wave: VizFactory<WaveSpec> = (cv, s) => {
  let w = s.w;
  const S = surface(cv, (c, W, H, P) => {
    const TM = 4 * Math.PI, L = 24, R = 10, T = 30, B = 18, X = (t: number) => L + t / TM * (W - L - R), Y = (y: number) => T + (1 - (y + 1.2) / 2.4) * (H - T - B);
    if (s.mode === 'period') {
      const Tp = 2 * Math.PI / w, e = X(Math.min(Tp, TM));
      c.fillStyle = C.brand; c.globalAlpha = P.dk ? .25 : .13; c.fillRect(X(0), T - 4, e - X(0), H - T - B + 8); c.globalAlpha = 1;
      c.strokeStyle = C.brand; c.lineWidth = 2; const by = H - 8; c.beginPath(); c.moveTo(X(0), by - 5); c.lineTo(X(0), by); c.lineTo(e, by); c.lineTo(e, by - 5); c.stroke();
      c.fillStyle = C.brand; c.font = KO; c.fillText(`한 번 왕복 T = 2π/ω = ${Tp.toFixed(2)}`, L + 4, 18);
    }
    c.strokeStyle = P.mut; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, T - 6); c.lineTo(L, H - B + 4); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke();
    c.fillStyle = P.sub; c.font = 'italic 700 13px "Times New Roman",serif'; c.fillText('x', L - 14, T + 4); c.fillText('t', W - R - 8, Y(0) - 6);
    c.strokeStyle = C.curve; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 300; i++) { const t = i / 300 * TM; i ? c.lineTo(X(t), Y(Math.cos(w * t))) : c.moveTo(X(t), Y(Math.cos(w * t))); } c.stroke();
    if (s.mode === 'slope') {
      const t0 = Math.PI / (2 * w), m = -w, sx = (W - L - R) / TM, sy = (H - T - B) / 2.4, k = m * sy / sx, dx = 40 / Math.hypot(1, k);
      c.strokeStyle = C.accent; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(t0) - dx, Y(0) + k * dx); c.lineTo(X(t0) + dx, Y(0) - k * dx); c.stroke();
      c.fillStyle = C.accent; c.beginPath(); c.arc(X(t0), Y(0), 6, 0, 7); c.fill();
      c.font = KO; c.fillText(`가장 가파른 기울기 = −ω = −${w.toFixed(2)}`, L + 4, 18);
    }
  });
  return { set(p, v) { if (p === 'w') { w = v; S.invalidate(); } }, stop: () => S.stop() };
};

export const workArea: VizFactory<WorkSpec> = (cv, s) => {
  let x = s.x;
  const S = surface(cv, (c, W, H, P) => {
    const L = 30, R = 14, T = 30, B = 22, M = 1.6, X = (v: number) => L + v / M * (W - L - R), Y = (f: number) => H - B - f / M * (H - T - B), n = 8, bw = x / n;
    for (let i = 0; i < n; i++) { const f = (i + .5) * bw; c.fillStyle = C.accent; c.globalAlpha = i % 2 ? .35 : .55; c.fillRect(X(i * bw), Y(f), X(bw) - X(0), Y(0) - Y(f)); } c.globalAlpha = 1;
    c.strokeStyle = C.accent; c.lineWidth = 2; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(x), Y(x)); c.lineTo(X(x), Y(0)); c.closePath(); c.stroke();
    c.strokeStyle = P.mut; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, T - 8); c.lineTo(L, H - B); c.lineTo(W - R, H - B); c.stroke();
    c.strokeStyle = P.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(M), Y(M)); c.stroke();
    c.fillStyle = P.sub; c.font = 'italic 700 13px "Times New Roman",serif'; c.fillText('kx', X(M) - 30, Y(M) + 4); c.fillText('x', W - R - 6, H - B + 15); c.fillText('F', L - 16, T);
    c.font = '700 12px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText('x', X(x), H - B + 15); c.textAlign = 'left';
    c.fillStyle = C.accentInk; c.font = KO; c.fillText(`넓이 = ½·x·kx = ${(x * x / 2).toFixed(2)}`, L + 4, 18);
  });
  return { set(p, v) { if (p === 'x') { x = v; S.invalidate(); } }, stop: () => S.stop() };
};

export const circle: VizFactory<CircleSpec> = (cv, s) => {
  let a = s.a;
  const S = surface(cv, (c, W, H, P) => {
    const r = Math.min(H / 2 - 18, W * .2), cx = r + 22, cy = H / 2, px = cx + r * Math.cos(a), py = cy - r * Math.sin(a);
    c.strokeStyle = P.mut; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - r - 12, cy); c.lineTo(cx + r + 12, cy); c.moveTo(cx, cy - r - 12); c.lineTo(cx, cy + r + 12); c.stroke();
    c.strokeStyle = P.sub; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.strokeStyle = C.brand; c.lineWidth = s.arc ? 6 : 2; c.beginPath(); c.arc(cx, cy, s.arc ? r : 16, 0, -a, true); c.stroke();
    c.strokeStyle = P.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, py); c.stroke();
    c.strokeStyle = C.ok; c.lineWidth = 4; c.beginPath(); c.moveTo(px, cy); c.lineTo(px, py); c.stroke();
    c.strokeStyle = C.accent; c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, cy); c.stroke();
    c.fillStyle = C.brand; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill();
    const tx = cx + r + 30; c.font = '700 14px "IBM Plex Sans KR",sans-serif';
    c.fillStyle = C.brand; c.fillText(`θ = ${a.toFixed(2)} rad`, tx, cy - 34);
    c.fillStyle = P.sub; c.font = '700 12px "IBM Plex Sans KR",sans-serif'; c.fillText(`(= ${Math.round(a * 180 / Math.PI)}°)`, tx, cy - 18);
    c.font = '700 14px "IBM Plex Sans KR",sans-serif';
    if (s.arc) { c.fillStyle = C.brand; c.fillText(`호의 길이 = ${a.toFixed(2)}`, tx, cy + 8); }
    c.fillStyle = C.accentInk; c.fillText(`cos θ = ${Math.cos(a).toFixed(2)}`, tx, cy + (s.arc ? 30 : 8));
    c.fillStyle = C.okInk; c.fillText(`sin θ = ${Math.sin(a).toFixed(2)}`, tx, cy + (s.arc ? 52 : 30));
  });
  return { set(p, v) { if (p === 'a') { a = v; S.invalidate(); } }, stop: () => S.stop() };
};
