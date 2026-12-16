import { C } from '../ui/theme';
/** Game-feel effects: particles, stamps, shakes, toasts. Pure presentation, no game state. */
import { $, RM, center } from '../core/dom';

const fx = document.createElement('canvas'); fx.id = 'fx';
const vigEl = document.createElement('div'); vigEl.id = 'vig';
document.body.append(vigEl, fx);
const fc = fx.getContext('2d')!;
type P = { x: number; y: number; vx: number; vy: number; r: number; c: string; l: number; rot: number; vr: number; sh: number };
let parts: P[] = [], running = false;
const sizeFx = () => { const d = devicePixelRatio || 1; fx.width = innerWidth * d; fx.height = innerHeight * d; fc.setTransform(d, 0, 0, d, 0, 0); };
addEventListener('resize', sizeFx); sizeFx();

export function burst(x: number, y: number, n = 28, cols = [C.gold, C.ok, C.brand, C.accent, C.white], pow = 1) {
  if (RM) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = (3 + Math.random() * 7) * pow;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3 * pow, r: 3 + Math.random() * 5, c: cols[i % cols.length], l: 1, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, sh: i % 3 });
  }
  if (!running) { running = true; requestAnimationFrame(loop); }
}
function star(r: number) { fc.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; fc.lineTo(Math.cos(a) * q, Math.sin(a) * q); } fc.closePath(); fc.fill(); }
function loop() {
  fc.clearRect(0, 0, innerWidth, innerHeight); parts = parts.filter(p => p.l > 0);
  for (const p of parts) {
    p.vy += .35; p.vx *= .98; p.x += p.vx; p.y += p.vy; p.l -= .02; p.rot += p.vr;
    fc.save(); fc.globalAlpha = Math.max(p.l, 0); fc.fillStyle = p.c; fc.translate(p.x, p.y); fc.rotate(p.rot);
    if (p.sh === 0) star(p.r * 1.4); else if (p.sh === 1) fc.fillRect(-p.r / 2, -p.r, p.r, p.r * 2); else { fc.beginPath(); fc.arc(0, 0, p.r * .7, 0, 7); fc.fill(); }
    fc.restore();
  }
  if (parts.length) requestAnimationFrame(loop); else { running = false; fc.clearRect(0, 0, innerWidth, innerHeight); }
}
export function floatTxt(t: string, x: number, y: number, cls = 'xpf', dur = 1000) {
  const d = document.createElement('div'); d.className = cls; d.textContent = t; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d);
  d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.3)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) translateY(-70px) scale(1)', opacity: 0 }], { duration: RM ? 10 : dur, easing: 'cubic-bezier(.2,.9,.3,1)' }).onfinish = () => d.remove();
}
export function ring(x: number, y: number, col = C.brand, size = 120) {
  if (RM) return;
  const d = document.createElement('div'); d.className = 'ring'; d.style.borderColor = col; document.body.appendChild(d);
  const T = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  d.animate([{ transform: T, width: '16px', height: '16px', opacity: 1 }, { transform: T, width: size + 'px', height: size + 'px', opacity: 0, borderWidth: '1px' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
}
export function stamp(txt: string, x: number, y: number) {
  if (RM) return;
  const d = document.createElement('div'); d.className = 'stamp'; d.textContent = txt; document.body.appendChild(d);
  const T = (s: number) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(-8deg) scale(${s})`;
  d.animate([{ transform: T(3), opacity: 0 }, { transform: T(.88), opacity: 1, offset: .28 }, { transform: T(1.04), opacity: 1, offset: .42 }, { transform: T(1), opacity: 1, offset: .8 }, { transform: T(1.1), opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => d.remove();
}
export function shake(el: Element | null, m = 8, dur = 320) {
  if (RM || !el) return;
  el.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: i === 6 ? 'none' : `translate(${(Math.random() - .5) * m * 2 * (1 - i / 7)}px,${(Math.random() - .5) * m * (1 - i / 7)}px)` })), { duration: dur });
}
export function noShake(el: Element | null) {
  if (RM || !el) return;
  el.animate([{ transform: 'none' }, { transform: 'translateX(-14px)' }, { transform: 'translateX(12px)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 400 });
}
export function vignette() { if (!RM) vigEl.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 0 }], { duration: 600 }); }
export function popEl(el: Element | null, big = 1.5) { if (!RM && el) el.animate([{ transform: `scale(${big})` }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3,1.8,.5,1)' }); }

let tt = 0;
export function toast(t: string) {
  const e = $('#toast'); if (!e) return;
  e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => e.classList.remove('on'), 1700);
}
/** flying coins from an element into a counter; onEach(add) is called as each coin lands */
export function coinsTo(from: Element, to: Element, gain: number, onEach: (add: number, i: number) => void) {
  const [x0, y0] = center(from), [tx, ty] = center(to), n = Math.min(8, 3 + Math.round(gain / 6));
  if (RM) { onEach(gain, 0); return; }
  let got = 0;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'coin'; d.textContent = '✦'; document.body.appendChild(d);
    const ox = x0 + (Math.random() - .5) * 120, oy = y0 + (Math.random() - .5) * 70;
    d.animate([{ transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(.3)` }, { transform: `translate(${ox}px,${oy}px) translate(-50%,-50%) scale(1.3)`, offset: .35 }, { transform: `translate(${tx}px,${ty}px) translate(-50%,-50%) scale(.7)` }], { duration: 700, delay: i * 55, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'backwards' })
      .onfinish = () => { d.remove(); got++; onEach(got === n ? gain - Math.round(gain / n) * (n - 1) : Math.round(gain / n), got); };
  }
}
