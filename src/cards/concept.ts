/** Concept card: a figure (optional sliders) and short steps shown one at a time. */
import type { Card } from '../content/schema';
import type { CardView } from './types';
import { rich, K } from '../math/tex';
import { $, $$, esc } from '../core/dom';
import { createViz, vizCanvas, type VizInstance } from '../viz';
import { controlsHtml, bindControls } from '../ui/controls';
import { gapsHtml } from '../ui/bridge';
import { setPrimary } from '../ui/shell';
import { popEl } from '../fx/juice';
import { sfx } from '../fx/audio';

type C = Extract<Card, { type: 'concept' }>;
export const glossHtml = (g: [string, string][]) => g.length ? `<div class="gloss">${g.map(([t, s]) => `<span class="gl">${K(t)}<small>${esc(s)}</small></span>`).join('')}</div>` : '';

export function conceptCard(c: C): CardView {
  let viz: VizInstance | null = null, step = 0, seen = 0, main: HTMLElement, timer = 0;
  const n = c.steps.length;
  const label = (i: number) => i < n - 1 ? `다음 (${i + 1}/${n})` : '알겠어요';
  const run = (i: number) => { const d = c.steps[i].do; if (d) viz?.action?.(d); };
  function show(i: number) {
    const ps = $$('.stp', main); if (!ps[i]) return;
    step = i; seen = Math.max(seen, i);
    ps.forEach((p, j) => p.classList.toggle('hid', j !== i)); popEl(ps[i], .94);
    $$<HTMLButtonElement>('.dot', main).forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.toggle('seen', j !== i && j <= seen); d.disabled = j > seen; });
    setPrimary(label(i), 'pur'); run(i);
  }
  return {
    prompt: c.prompt, hints: [], primary: [label(0), 'pur'],
    body: (c.viz ? vizCanvas(c.viz) : '') + controlsHtml(c.controls)
      + (c.viz?.type === 'spring' && c.viz.readout ? '<p class="tout" id="tout"></p>' : '')
      + glossHtml(c.gloss)
      + `<div class="steps">${c.steps.map((s, i) => `<div class="stp${i ? ' hid' : ''}">${rich(s.text)}${gapsHtml(s.bridges)}</div>`).join('')}</div>`
      + (n > 1 ? `<div class="dots">${c.steps.map((_, i) => `<button class="dot${i ? '' : ' on'}" data-d="${i}" aria-label="${i + 1}번째 설명"${i ? ' disabled' : ''}></button>`).join('')}</div>` : ''),
    mount(m) {
      main = m;
      if (c.viz) { viz = createViz($<HTMLCanvasElement>('#cv', m)!, c.viz); bindControls(m, c.controls, viz, 'c', $('#tout', m)); }
      $$('.dot', m).forEach(d => d.onclick = () => { show(+d.dataset.d!); sfx.tap(); });
      // let the learner look at the figure for a moment before the first step's action
      if (c.steps[0].do) timer = window.setTimeout(() => { if (step === 0) run(0); }, 900);
    },
    submit() { if (step < n - 1) { show(step + 1); return { kind: 'step' }; } return { kind: 'understood' }; },
    stop() { clearTimeout(timer); viz?.stop(); },
  };
}
