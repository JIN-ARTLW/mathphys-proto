import { C } from '../ui/theme';
/** x(t) graph with a secant over Δt and the tangent at t0: what a derivative is. */
import type { Viz } from '../content/schema';
import type { VizFactory, VizInstance } from './types';
import { clamp, RM } from '../core/dom';
import { sfx, sound } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { surface, roundRect, COLORS } from './canvas';

type Spec = Extract<Viz, { type: 'graph' }>;
const FN: Record<Spec['fn'], [(t: number) => number, (t: number) => number]> = {
  cos: [Math.cos, t => -Math.sin(t)], sin: [Math.sin, Math.cos], negsin: [t => -Math.sin(t), t => -Math.cos(t)],
};
const TM = 2 * Math.PI;

export const graph: VizFactory<Spec> = (cv, s) => {
  const [f, df] = FN[s.fn], col = COLORS[s.color];
  let t0 = s.t0, dt = s.dt, reveal = !s.hide, drag = false;
  const L = s.rail ? 44 : 30, R = 12, T = 34, B = 18;
  const n2 = (v: number) => (Math.abs(v) < .005 ? 0 : v).toFixed(2);
  const S = surface(cv, (c, W, H, P) => {
    const X = (t: number) => L + t / TM * (W - L - R), Y = (y: number) => T + (1 - (y + 1.2) / 2.4) * (H - T - B);
    c.lineCap = 'round';
    c.strokeStyle = P.mut; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, T - 6); c.lineTo(L, H - B + 4); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke();
    c.fillStyle = P.sub; c.font = 'italic 700 13px "Times New Roman",serif'; c.fillText(s.label, L - 12, T + 4); c.fillText('t', W - R - 8, Y(0) - 6);
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 120; i++) { const t = i / 120 * TM; i ? c.lineTo(X(t), Y(f(t))) : c.moveTo(X(t), Y(f(t))); } c.stroke();
    const t1 = Math.min(t0 + dt, TM), x0 = f(t0), x1 = f(t1), sl = (x1 - x0) / (t1 - t0), tg = df(t0);
    const rail = (eyes: boolean) => { if (!s.rail) return; c.fillStyle = P.mut; c.fillRect(12, T - 4, 4, H - T - B + 8); c.fillStyle = C.brand; roundRect(c, 6, Y(x0) - 8, 16, 16, 4); c.fill(); if (eyes) { c.fillStyle = C.eye; c.fillRect(10, Y(x0) - 4, 2, 2); c.fillRect(16, Y(x0) - 4, 2, 2); } };
    if (!reveal) { c.fillStyle = C.brand; c.beginPath(); c.arc(X(t0), Y(x0), 7, 0, 7); c.fill(); rail(false); return; }
    const line = (m: number, stroke: string, dash: number[], w: number) => { c.save(); c.beginPath(); c.rect(L, T - 8, W - L - R, H - T - B + 12); c.clip(); c.setLineDash(dash); c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); c.moveTo(X(0), Y(x0 - m * t0)); c.lineTo(X(TM), Y(x0 + m * (TM - t0))); c.stroke(); c.restore(); };
    line(tg, C.accent, [6, 6], 2); line(sl, C.brand, [], 2.5);
    if (dt > .12) {
      c.strokeStyle = P.sub; c.lineWidth = 1.5; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(X(t0), Y(x0)); c.lineTo(X(t1), Y(x0)); c.lineTo(X(t1), Y(x1)); c.stroke(); c.setLineDash([]);
      c.fillStyle = P.sub; c.font = '700 12px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText('Δt', (X(t0) + X(t1)) / 2, Y(x0) + (x1 > x0 ? 15 : -6)); c.textAlign = 'left'; c.fillText('Δ' + s.label, X(t1) + 5, (Y(x0) + Y(x1)) / 2 + 4);
    }
    ([[t0, x0, 7], [t1, x1, 5]] as const).forEach(([a, b, r]) => { c.fillStyle = C.brand; c.beginPath(); c.arc(X(a), Y(b), r, 0, 7); c.fill(); });
    c.strokeStyle = C.white; c.lineWidth = 2; c.beginPath(); c.arc(X(t0), Y(x0), 7, 0, 7); c.stroke();
    rail(true);
    c.font = '700 13px "IBM Plex Sans KR",sans-serif'; c.fillStyle = C.brand; c.fillText(`할선 기울기 ${n2(sl)}`, L + 4, 16);
    c.fillStyle = C.accent; c.textAlign = 'right'; c.fillText(`접선 기울기 ${n2(tg)}`, W - R, 16); c.textAlign = 'left';
    if (Math.abs(sl - tg) < .03) { c.fillStyle = C.ok; c.textAlign = 'center'; c.fillText('거의 같아요!', (L + W - R) / 2, 30); c.textAlign = 'left'; }
  });
  const tOf = (px: number) => (px - L) / (S.W - L - R) * TM;
  cv.addEventListener('pointerdown', e => { if (Math.abs(e.offsetX - (L + t0 / TM * (S.W - L - R))) < 40) { drag = true; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } sound.unlock(); sfx.lift(); buzz(6); } });
  cv.addEventListener('pointermove', e => { if (drag) { t0 = clamp(tOf(e.offsetX), .05, TM - .05); S.invalidate(); } });
  const rel = () => { if (drag) { drag = false; sfx.tap(); } };
  cv.addEventListener('pointerup', rel); cv.addEventListener('pointercancel', rel);

  let alive = true;
  const inst: VizInstance = {
    set(p, v) { if (p === 'dt') dt = v; if (p === 't0') t0 = clamp(v, .05, TM - .05); S.invalidate(); },
    action(name) {
      if (name !== 'shrinkDt') return;
      // animate Δt down to almost 0 so the secant visibly becomes the tangent
      const a = dt, start = performance.now(), D = RM ? 1 : 1600; let lastTick = 0;
      const step = (now: number) => {
        if (!alive) return;
        const k = clamp((now - start) / D, 0, 1), v = a + (.02 - a) * (1 - (1 - k) ** 3);
        dt = v; S.invalidate(); inst.onParam?.('dt', v);
        if (now - lastTick > 110) { sfx.tick(); lastTick = now; }
        if (k < 1) requestAnimationFrame(step); else { sfx.snap(3); buzz(10); }
      };
      requestAnimationFrame(step);
    },
    answer() { if (s.onAnswer === 'reveal') { reveal = true; S.invalidate(); } },
    stop() { alive = false; S.stop(); },
  };
  return inst;
};
