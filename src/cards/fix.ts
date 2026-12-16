import { C } from '../ui/theme';
/** Fix card: find the wrong line in a derivation (phase 0), then rebuild it with blocks (phase 1). */
import type { Card } from '../content/schema';
import type { CardView, CardEnv } from './types';
import { judge } from '../content/judge';
import { K } from '../math/tex';
import { $, $$, center } from '../core/dom';
import { sfx } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { burst, ring, stamp, shake, popEl } from '../fx/juice';
import { ui, face, FACES } from '../ui/shell';
import { mountBlocks, poolHtml, templateHtml, type BlockBoard } from './blocks';

type F = Extract<Card, { type: 'fix' }>;

export function fixCard(c: F, env: CardEnv): CardView {
  const wrong = c.wrongLine - 1;
  if (env.phase === 0) {
    let pick = -1, main: HTMLElement;
    const choose = (i: number) => {
      pick = i; const l = $(`.ln[data-l="${i}"]`, main);
      $$('.ln[data-l]', main).forEach(x => x.classList.toggle('sel', x === l)); sfx.tap(); buzz(6); popEl(l, 1.04);
    };
    return {
      prompt: c.prompt, hints: c.hints, primary: ['확인', ''],
      body: `<div class="lines" id="zone">${c.lines.map((l, i) => `<button class="ln" data-l="${i}"><span class="n">${i + 1}</span>${K(l)}</button>`).join('')}</div>`,
      mount(m) { main = m; $$('.ln[data-l]', m).forEach(l => l.onclick = () => choose(+l.dataset.l!)); },
      submit() {
        if (pick < 0) return { kind: 'nudge', msg: '틀린 줄을 탭해서 골라주세요' };
        if (pick === wrong) {
          const ln = $(`.ln[data-l="${wrong}"]`, main)!; ln.classList.add('badl'); sfx.thump(); buzz(25);
          ln.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1.08)', offset: .6 }, { transform: 'none' }], { duration: 200 });
          setTimeout(() => { const [x, y] = center(ln); burst(x, y, 22, [C.bad, C.gold, C.white], .9); ring(x, y, C.bad, 220); stamp('찾았다!', x, y); shake(ui.app, 5); face(FACES.focus); }, 120);
          return { kind: 'found' };
        }
        return { kind: 'verdict', verdict: { ok: false, mis: c.wrongPick.mis, fb: c.wrongPick.fb }, explain: '', answer: c.wrongPick.answer, bridges: c.bridges, chosen: [] };
      },
      key: n => { if (n <= c.lines.length) choose(n - 1); },
      stop() {},
    };
  }
  const r = c.repair; let board: BlockBoard;
  return {
    prompt: r.prompt, hints: r.hints, face: FACES.focus, primary: ['확인', ''],
    body: `<div class="lines">${c.lines.slice(0, wrong).map((l, i) => `<div class="ln st"><span class="n">${i + 1}</span>${K(l)}</div>`).join('')}</div>`
      + `<div class="eq" id="zone">${templateHtml(r.template)}</div>` + poolHtml(r.blocks),
    mount(m) { board = mountBlocks(m, r.blocks, { tutorial: env.firstBlocks }); },
    submit() {
      if (board.sel.includes(null)) return { kind: 'nudge', msg: '빈칸을 모두 채워주세요' };
      board.lock(true);
      return { kind: 'verdict', verdict: judge(r, board.sel), explain: r.explain, answer: r.answer, bridges: [...new Set([...r.bridges, ...c.bridges])], chosen: board.chosen() };
    },
    showResult(ok) { board.mark(ok); },
    key: n => board.placeByIndex(n),
    stop() { board?.stop(); },
  };
}
