/** The fixed app frame (header / main / footer / sheet / bridge layer) and fit-to-screen. */
import { $ } from '../core/dom';

export const ui = {
  app: $('#app')!, main: $('#main')!, header: $('#hd')!, footer: $('#ft')!, primary: $('#chk') as HTMLButtonElement,
  sheet: $('#sheet')!, bridge: $('#brg')!,
};

/**
 * No-scroll rule: every screen must fit. When main overflows, step down to denser
 * layouts (t1, then t2; see styles). fit() starts fresh, tighten() only gets denser.
 */
export function fit() { ui.main.classList.remove('t1', 't2'); tighten(); }
export function tighten() {
  for (const c of ['t1', 't2']) { if (ui.main.scrollHeight <= ui.main.clientHeight + 1) return; ui.main.classList.add(c); }
}
addEventListener('resize', fit);
// math fonts arrive after the first layout and make formulas taller: measure again
document.fonts?.addEventListener('loadingdone', () => tighten());
document.fonts?.ready.then(() => tighten());

/** mascot placeholder (the mascot is not decided yet) */
export const FACES = { idle: '(•ᴗ•)', hint: '(•ᴗ•)ノ', focus: '(•̀ᴗ•́)', happy: '(★ᴗ★)', party: '\\(★ᴗ★)/', sad: '(•︵•)' };
export function face(f: string) { const e = $('#face'); if (e) e.textContent = f; }

export function setPrimary(label: string, style: '' | 'pur' | 'bad' = '') {
  ui.primary.className = 'btn' + (style ? ' ' + style : ''); ui.primary.textContent = label;
}
export function showFooter(on: boolean) { ui.footer.classList.toggle('hide', !on); }
export function enterAnim(el: Element, dx = 36) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate([{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' });
}
