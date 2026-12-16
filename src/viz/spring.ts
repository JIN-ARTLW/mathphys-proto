import { C } from '../ui/theme';
/** Mass on a spring: draggable, force arrow, energy bars, side-by-side rows, swappable force law. */
import type { Viz } from '../content/schema';
import type { VizFactory } from './types';
import { clamp } from '../core/dom';
import { sfx, sound } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { surface, roundRect, COLORS } from './canvas';

type Spec = Extract<Viz, { type: 'spring' }>;
type Row = { m: number; label?: string; count: boolean; col: string; dk: string; x: number; v: number; run: boolean; cnt: number; pv: number };
const LAWS: Record<string, (x: number, v: number, k: number) => number> = {
  restore: (x, _v, k) => -k * x, push: (x, _v, k) => k * x, square: (x, _v, k) => -k * x * x, damp: (_x, v, k) => -k * v,
};
const TIME_SCALE = 2.2;

export const spring: VizFactory<Spec> = (cv, s) => {
  let k = 1, law = LAWS.restore, showForce = s.force, msg = '', msgCol = '', drag = -1, E0 = .5 * s.x0 * s.x0;
  const rows: Row[] = s.rows.map(r => ({ ...r, col: COLORS[r.color][0], dk: COLORS[r.color][1], x: s.x0, v: 0, run: false, cnt: 0, pv: 0 }));
  let onOut: (() => void) | null = null;
  const go = () => { rows.forEach(r => { r.run = true; r.x = s.x0; r.v = 0; r.pv = 0; r.cnt = 0; }); E0 = .5 * k * s.x0 * s.x0; };

  const tick = (dt: number) => rows.forEach((r, i) => {
    if (!r.run || drag === i) return;
    const sub = 8, h = dt * TIME_SCALE / sub;
    for (let j = 0; j < sub; j++) { r.v += law(r.x, r.v, k) / r.m * h; r.x += r.v * h; }
    if (r.pv > 0 && r.v <= 0 && r.x > 0) r.cnt++; r.pv = r.v;
    if (Math.abs(r.x) > 2.1) { r.run = false; r.x = Math.sign(r.x) * 2.1; onOut?.(); }
  });
  const S = surface(cv, (c, W, H, P) => {
    const eqX = W * .5, sc = W * .27, A = s.energy ? H - 70 : H, n = rows.length, rh = A / n;
    c.setLineDash([4, 7]); c.strokeStyle = P.mut; c.lineWidth = 2; c.beginPath(); c.moveTo(eqX, 10); c.lineTo(eqX, A - 6); c.stroke(); c.setLineDash([]);
    rows.forEach((r, i) => {
      const cy = rh * i + rh / 2 + (n === 1 ? 8 : 0), sz = clamp(28 + 12 * Math.sqrt(r.m), 36, 60), mx = eqX + r.x * sc, left = mx - sz / 2;
      c.fillStyle = P.mut; c.fillRect(10, cy - sz / 2 - 8, 7, sz + 16);
      const end = Math.max(left, 34), L = end - 26; c.strokeStyle = P.ink; c.lineWidth = 1.4 + k * .7; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(17, cy); c.lineTo(24, cy); for (let j = 0; j < 14; j++) c.lineTo(24 + L * (j + .5) / 14, cy + (j % 2 ? -9 : 9)); c.lineTo(end, cy); c.stroke();
      roundRect(c, left, cy - sz / 2 + 5, sz, sz, 10); c.fillStyle = r.dk; c.fill();
      roundRect(c, left, cy - sz / 2, sz, sz, 10); c.fillStyle = r.col; c.fill();
      c.fillStyle = C.eye; c.beginPath(); c.arc(mx - 7, cy - sz / 2 + 14, 2.8, 0, 7); c.arc(mx + 7, cy - sz / 2 + 14, 2.8, 0, 7); c.fill();
      if (r.label) { c.fillStyle = C.white; c.font = '700 14px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText(r.label, mx, cy + sz / 2 - 9); c.textAlign = 'left'; }
      if (showForce) {
        const F = law(r.x, r.v, k), len = clamp(F * sc * .55, -W * .3, W * .3), y = cy - sz / 2 - 14;
        if (Math.abs(len) > 3) {
          c.strokeStyle = c.fillStyle = C.accent; c.lineWidth = 4; c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + len, y); c.stroke();
          const sg = Math.sign(len); c.beginPath(); c.moveTo(mx + len + sg * 8, y); c.lineTo(mx + len - sg * 4, y - 7); c.lineTo(mx + len - sg * 4, y + 7); c.fill();
          c.font = '700 13px "IBM Plex Sans KR",sans-serif'; c.fillText('F', mx + len / 2 - 4, y - 8);
        }
      }
      if (r.count) { c.fillStyle = P.ink; c.font = '700 14px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'right'; c.fillText('왕복 ' + r.cnt, W - 12, cy + 5); c.textAlign = 'left'; }
    });
    if (s.energy) {
      const r = rows[0], KE = .5 * r.m * r.v * r.v, PE = .5 * k * r.x * r.x, E = Math.max(E0, 1e-6), bw = W - 96;
      ([['운동 E', C.brand, KE], ['탄성 E', C.accent, PE]] as const).forEach(([lab, col, val], j) => {
        const y = A + 12 + j * 26; c.fillStyle = P.ink; c.font = '700 13px "IBM Plex Sans KR",sans-serif'; c.fillText(lab, 12, y + 12);
        c.fillStyle = P.mut; roundRect(c, 74, y, bw, 16, 8); c.fill(); const w = clamp(val / E, 0, 1) * bw;
        if (w > 2) { c.fillStyle = col; roundRect(c, 74, y, w, 16, 8); c.fill(); }
      });
    }
    if (msg) { c.font = '700 15px "IBM Plex Sans KR",sans-serif'; c.fillStyle = msgCol || P.ink; c.textAlign = 'center'; c.fillText(msg, W / 2, 22); c.textAlign = 'left'; }
  }, { continuous: true, tick });

  if (s.drag) {
    const hit = (e: PointerEvent) => Math.abs(e.offsetX - (S.W * .5 + rows[0].x * S.W * .27)) < 46;
    cv.addEventListener('pointerdown', e => { if (hit(e)) { drag = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } sound.unlock(); sfx.lift(); buzz(6); } });
    cv.addEventListener('pointermove', e => { if (drag === 0) { const r = rows[0]; r.x = clamp((e.offsetX - S.W * .5) / (S.W * .27), -1.5, 1.5); r.v = 0; E0 = .5 * k * r.x * r.x; } });
    const rel = () => { if (drag === 0) { drag = -1; rows[0].run = true; rows[0].pv = 0; sfx.tap(); } };
    cv.addEventListener('pointerup', rel); cv.addEventListener('pointercancel', rel);
  }
  if (s.autostart) go();

  return {
    set(p, v) { if (p === 'k') k = v; if (p === 'm') rows[0].m = v; if (s.restartOnChange) go(); },
    readout: s.readout === 'period' ? () => `한 번 왕복하는 데 ${(2 * Math.PI * Math.sqrt(rows[0].m / k) / TIME_SCALE).toFixed(2)}초` : undefined,
    answer(ok, chosen) {
      if (s.onAnswer === 'restart') { go(); return; }
      if (s.onAnswer !== 'blockForce') return;
      const b = chosen[0]; law = LAWS[b?.force ?? 'restore']; showForce = true; msg = '';
      onOut = () => { msg = b?.msg ?? ''; msgCol = C.bad; };
      go();
      if (b?.force === 'damp') setTimeout(() => { msg = b.msg ?? ''; msgCol = C.bad; }, 700);
      if (ok && s.okMessage) setTimeout(() => { msg = s.okMessage!; msgCol = C.ok; }, 500);
    },
    stop: () => S.stop(),
  };
};
