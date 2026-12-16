/** Slot card (fill a formula / sentence) and order card (put derivation steps in order). */
import type { Card } from '../content/schema';
import type { CardView, CardEnv } from './types';
import { judge } from '../content/judge';
import { $ } from '../core/dom';
import { createViz, vizCanvas, type VizInstance } from '../viz';
import { mountBlocks, poolHtml, templateHtml, orderHtml, type BlockBoard } from './blocks';
import { glossHtml } from './concept';

type S = Extract<Card, { type: 'slots' }>;
type O = Extract<Card, { type: 'order' }>;

export function slotsCard(c: S, env: CardEnv): CardView {
  let viz: VizInstance | null = null, board: BlockBoard;
  return {
    prompt: c.prompt, hints: c.hints, primary: ['확인', ''],
    body: (c.viz ? vizCanvas(c.viz) : '') + glossHtml(c.gloss) + `<div class="eq" id="zone">${templateHtml(c.template)}</div>` + poolHtml(c.blocks),
    mount(m) {
      if (c.viz) viz = createViz($<HTMLCanvasElement>('#cv', m)!, c.viz);
      board = mountBlocks(m, c.blocks, { tutorial: env.firstBlocks });
    },
    submit() {
      if (board.sel.includes(null)) return { kind: 'nudge', msg: '빈칸을 모두 채워주세요' };
      board.lock(true);
      return { kind: 'verdict', verdict: judge(c, board.sel), explain: c.explain, answer: c.answer, bridges: c.bridges, chosen: board.chosen() };
    },
    showResult(ok, chosen) { board.mark(ok); viz?.answer?.(ok, chosen); },
    key: n => board.placeByIndex(n),
    stop() { board?.stop(); viz?.stop(); },
  };
}

export function orderCard(c: O, env: CardEnv): CardView {
  let board: BlockBoard;
  return {
    prompt: c.prompt, hints: c.hints, primary: ['확인', ''],
    body: orderHtml(c.answers[0].length) + poolHtml(c.blocks, true),
    mount(m) { board = mountBlocks(m, c.blocks, { tutorial: env.firstBlocks }); },
    submit() {
      if (board.sel.includes(null)) return { kind: 'nudge', msg: '카드를 모두 놓아주세요' };
      board.lock(true);
      return { kind: 'verdict', verdict: judge(c, board.sel), explain: c.explain, answer: c.answer, bridges: c.bridges, chosen: board.chosen() };
    },
    showResult(ok) { board.mark(ok); },
    key: n => board.placeByIndex(n),
    stop() { board?.stop(); },
  };
}
