import { C } from '../ui/theme';
/** Formula blocks: tap or drag into slots, tap a placed block to take it out. Shared by every block card. */
import type { Block, Template } from '../content/schema';
import { K } from '../math/tex';
import { $, $$, RM, center, clamp, shuffle, esc } from '../core/dom';
import { sfx, sound } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { burst, ring, popEl, shake, toast } from '../fx/juice';
import { tighten } from '../ui/shell';

const inner = (b: Block) => b.label ? `<span class="ct">${esc(b.label)}</span>${K(b.tex!)}` : b.text != null && !b.tex ? `<span class="w">${esc(b.text)}</span>` : K(b.tex!);
const cls = (b: Block) => 'blk' + (b.label ? ' card' : '');

export const poolHtml = (bs: Block[], col = false) =>
  `<div class="pool${col ? ' col' : ''}" id="pool">${shuffle(bs).map(b => `<button class="${cls(b)}" data-b="${b.id}">${inner(b)}</button>`).join('')}</div>`;

export function templateHtml(t: Template): string {
  let n = 0; const slot = () => `<span class="slot" data-s="${n++}"></span>`;
  return t.map(it => {
    if (it === 'slot') return slot();
    if (it === 'frac') return `<span class="frac">${slot()}<b></b>${slot()}</span>`;
    if (it === 'sqrtfrac') return `<span class="sqrt"><s>√</s><span class="rad"><span class="frac">${slot()}<b></b>${slot()}</span></span></span>`;
    if ('tex' in it) return `<span class="tx">${K(it.tex)}</span>`;
    return `<span class="tx h">${esc(it.text)}</span>`;
  }).join('');
}
export const orderHtml = (n: number) =>
  `<div class="olist" id="zone">${Array.from({ length: n }, (_, i) => `<div class="orow"><span class="onum">${i + 1}</span><span class="slot wide" data-s="${i}"></span></div>`).join('')}</div>`;

export interface BlockBoard { sel: (string | null)[]; chosen(): Block[]; mark(ok: boolean): void; placeByIndex(n: number): void; lock(on: boolean): void; stop(): void }

export function mountBlocks(main: HTMLElement, blocks: Block[], opts: { tutorial?: boolean } = {}): BlockBoard {
  const sel: (string | null)[] = Array($$('.slot', main).length).fill(null);
  let placeN = 0, locked = false;
  const ac = new AbortController(), sig = { signal: ac.signal };
  const slotEl = (i: number) => $(`.slot[data-s="${i}"]`, main)!;
  const poolEl = (id: string) => $(`#pool .blk[data-b="${id}"]`, main)!;
  const byId = (id: string) => blocks.find(b => b.id === id)!;

  function unplace(si: number, anim = true) {
    const id = sel[si]; if (!id) return; sel[si] = null;
    const s = slotEl(si); s.innerHTML = ''; s.classList.remove('full', 'okf', 'badf');
    const p = poolEl(id); p.classList.remove('gone'); if (anim) { popEl(p, .6); sfx.tap(); buzz(5); }
  }
  function fill(si: number, id: string, from?: DOMRect) {
    const b = byId(id), s = slotEl(si); if (!s || !b) return;
    if (sel[si]) unplace(si, false);
    const was = sel.indexOf(id); if (was >= 0) unplace(was, false);
    sel[si] = id; poolEl(id).classList.add('gone'); s.classList.add('full'); s.classList.remove('okf', 'badf');
    s.innerHTML = `<span class="${cls(b)}" data-c="${si}" role="button" tabindex="0">${inner(b)}</span>`;
    const chip = s.firstElementChild as HTMLElement, n = placeN++; tighten();
    const land = () => {
      chip.style.opacity = ''; sfx.snap(n); buzz(12);
      const [x, y] = center(chip); burst(x, y, 10, [C.brand, C.white, C.gold], .55); ring(x, y, C.brand, Math.max(90, chip.offsetWidth * 1.6));
      if (!RM) { chip.animate([{ transform: 'scale(1.4,.65)' }, { transform: 'scale(.86,1.18)' }, { transform: 'scale(1.07,.94)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); s.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 280 }); }
    };
    if (!from || RM) { land(); return; }
    chip.style.opacity = '0'; const to = chip.getBoundingClientRect();
    const fl = document.createElement('span'); fl.className = cls(b) + ' fly'; fl.innerHTML = inner(b); document.body.appendChild(fl);
    const box = (r: DOMRect, dy = 0) => ({ left: r.left + 'px', top: (r.top + dy) + 'px', width: r.width + 'px', height: r.height + 'px' });
    fl.animate([{ ...box(from), transform: 'scale(1.1) rotate(-4deg)' }, { ...box(to, -18), transform: 'scale(1.12) rotate(2deg)', offset: .75 }, { ...box(to), transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.45,0,.9,.5)', fill: 'forwards' })
      .onfinish = () => { fl.remove(); land(); };
  }
  const placeNext = (id: string, from: DOMRect, el: HTMLElement) => {
    const si = sel.indexOf(null);
    if (si < 0) { toast('칸이 다 찼어요. 놓인 블록을 탭하면 빠져요'); shake(el, 4); return; }
    fill(si, id, from);
  };
  const nearSlot = (x: number, y: number) => {
    let best: HTMLElement | null = null, bd = 90;
    $$('.slot', main).forEach(s => { if (!s.offsetParent) return; const [cx, cy] = center(s); const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = s; } });
    return best as HTMLElement | null;
  };

  main.addEventListener('pointerdown', e => {
    const b = (e.target as Element).closest<HTMLElement>('#pool .blk');
    if (!b || b.classList.contains('gone') || locked) return;
    sound.unlock(); e.preventDefault();
    const id = b.dataset.b!, sx = e.clientX, sy = e.clientY;
    let drag: HTMLElement | null = null, hov: HTMLElement | null = null, r0: DOMRect;
    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!drag && Math.hypot(dx, dy) > 6) {
        r0 = b.getBoundingClientRect(); drag = b.cloneNode(true) as HTMLElement; drag.classList.add('fly');
        Object.assign(drag.style, { left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', height: r0.height + 'px' });
        document.body.appendChild(drag); b.classList.add('gone'); sfx.lift(); buzz(6);
      }
      if (!drag) return;
      const s = nearSlot(ev.clientX, ev.clientY); let tx = dx, ty = dy;
      if (s) { const [cx, cy] = center(s); tx += (cx - (r0.left + r0.width / 2 + dx)) * .45; ty += (cy - (r0.top + r0.height / 2 + dy)) * .45; }
      drag.style.transform = `translate(${tx}px,${ty}px) rotate(${clamp(dx * .05, -8, 8)}deg) scale(1.1)`;
      if (s !== hov) { hov?.classList.remove('hov'); hov = s; if (s) { s.classList.add('hov'); sfx.tick(); buzz(4); } }
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!drag) { placeNext(id, b.getBoundingClientRect(), b); return; }
      const r = drag.getBoundingClientRect(); hov?.classList.remove('hov');
      if (hov) { drag.remove(); fill(+hov.dataset.s!, id, r); }
      else { const d = drag; d.animate([{ transform: d.style.transform }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' }).onfinish = () => { d.remove(); b.classList.remove('gone'); sfx.tap(); }; }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }, sig);
  main.addEventListener('click', e => { const c = (e.target as Element).closest<HTMLElement>('.slot .blk'); if (c && !locked) unplace(+c.dataset.c!); }, sig);

  if (opts.tutorial) { const b = $('#pool .blk', main); if (b) { b.classList.add('bounce'); setTimeout(() => toast('블록을 탭하거나 끌어서 빈칸에 넣어요'), 500); } }

  return {
    sel,
    chosen: () => sel.filter(Boolean).map(id => byId(id!)),
    mark(ok) { $$('.slot', main).forEach(s => s.classList.add(ok ? 'okf' : 'badf')); if (!ok && !RM) $$('.slot.badf .blk', main).forEach(c => c.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }], { duration: 450 })); },
    placeByIndex(n) { const b = $$('#pool .blk', main).filter(x => !x.classList.contains('gone'))[n - 1]; if (b) { sound.unlock(); placeNext(b.dataset.b!, b.getBoundingClientRect(), b); } },
    lock(on) { locked = on; },
    stop() { ac.abort(); },
  };
}
