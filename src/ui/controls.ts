/** Sliders from content `controls:` wired to a viz. */
import type { Control } from '../content/schema';
import type { VizInstance } from '../viz';
import { K } from '../math/tex';
import { $, esc } from '../core/dom';
import { sfx } from '../fx/audio';

const fmt = (v: number) => v.toFixed(2);

export const controlsHtml = (cs: Control[], prefix = 'c', values: Record<string, number> = {}) =>
  cs.map(c => `<div class="sl"><label>${esc(c.label)} ${K(c.tex)} <b id="${prefix}-${c.param}-v"></b></label><input type="range" id="${prefix}-${c.param}" min="${c.min}" max="${c.max}" step="${c.step}" value="${values[c.param] ?? c.value}" aria-label="${esc(c.aria ?? c.label)}"></div>`).join('')
  + '';

/** returns the current values (so a bridge page can remember them) */
export function bindControls(root: ParentNode, cs: Control[], viz: VizInstance, prefix = 'c', readoutEl?: HTMLElement | null) {
  const values: Record<string, number> = {};
  const show = () => { if (readoutEl && viz.readout) readoutEl.textContent = viz.readout(); };
  for (const c of cs) {
    const input = $<HTMLInputElement>(`#${prefix}-${c.param}`, root)!, label = $(`#${prefix}-${c.param}-v`, root)!;
    const apply = (v: number) => { values[c.param] = v; label.textContent = fmt(v); };
    apply(+input.value); viz.set(c.param, +input.value);
    input.oninput = () => { apply(+input.value); viz.set(c.param, +input.value); show(); if (Math.random() < .4) sfx.tick(); };
  }
  viz.onParam = (p, v) => { const input = $<HTMLInputElement>(`#${prefix}-${p}`, root); if (input) { input.value = String(v); values[p] = v; $(`#${prefix}-${p}-v`, root)!.textContent = fmt(v); } };
  show();
  return values;
}
