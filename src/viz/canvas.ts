import { C } from '../ui/theme';
import { isDark } from '../core/dom';
import type { Palette } from './types';

export const palette = (): Palette => ({ dk: isDark(), ink: C.ink, mut: C.mut, sub: C.sub });
/** named colours content can ask for (viz rows `color:`, graph `color:`) → tokens */
export const COLORS = {
  get purple() { return [C.brand, C.brandD]; }, get orange() { return [C.accent, C.accentD]; },
  get blue() { return C.curve; }, get green() { return C.curve2; },
};

export function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/**
 * HiDPI canvas with a render loop.
 * - continuous: tick(dt) + draw every frame (simulations)
 * - otherwise: draw only after invalidate() (static figures driven by sliders)
 */
export function surface(cv: HTMLCanvasElement, draw: (c: CanvasRenderingContext2D, W: number, H: number, P: Palette) => void,
  opts: { continuous?: boolean; tick?: (dt: number) => void } = {}) {
  const c = cv.getContext('2d')!;
  let W = 0, H = 0, raf = 0, last = 0, dirty = true, on = true;
  const fit = () => { const d = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); dirty = true; };
  fit(); const ro = new ResizeObserver(fit); ro.observe(cv);
  const loop = (t: number) => {
    if (!on) return;
    if (opts.continuous) { const dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t; opts.tick?.(dt); dirty = true; }
    if (dirty) { dirty = false; c.clearRect(0, 0, W, H); draw(c, W, H, palette()); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    get W() { return W; }, get H() { return H; },
    invalidate() { dirty = true; },
    stop() { on = false; cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
