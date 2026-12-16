import { C } from './theme';
/**
 * 기초 다리: "모르겠어요?" opens the missing basic right where the learner got stuck.
 * Bridges stack (a bridge page can link a deeper bridge) and end with a check question
 * that costs no hearts. Closing returns to the exact same spot.
 */
import type { Bridge } from '../content/schema';
import { content } from '../content';
import { rich } from '../math/tex';
import { $, $$, RM, center, shuffle, esc } from '../core/dom';
import { createViz, vizCanvas, type VizInstance } from '../viz';
import { controlsHtml, bindControls } from './controls';
import { sfx, sound } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { burst, stamp, popEl, noShake, shake, toast } from '../fx/juice';
import { progress } from '../core/progress';
import { ui } from './shell';

type Frame = { b: Bridge; page: number; solved: boolean; order?: number[]; values?: Record<string, number> };
const stack: Frame[] = [];
let viz: VizInstance | null = null;
/** bridges opened in the current lesson run (for ✓ marks); the lesson screen replaces this */
let seen: string[] = [];
export const bridgeHooks = { onOpen: (_id: string) => {} };
export function useSeenList(list: string[]) { seen = list; }

export const gapsHtml = (ids: string[] | undefined, lead = '모르겠어요?') =>
  ids?.length ? `<div class="gaps"><span class="gq">${lead}</span>${ids.map(id => {
    const b = content.bridge(id); if (!b) return '';
    const s = seen.includes(id);
    return `<button class="gc${s ? ' seen' : ''}" data-g="${id}">${s ? '✓ ' : ''}${esc(b.title)}</button>`;
  }).join('')}</div>` : '';

export const bridgeLayer = {
  isOpen: () => stack.length > 0,
  open(id: string) {
    const b = content.bridge(id);
    if (!b || stack.some(f => f.b.id === id)) return;
    sound.unlock();
    stack.push({ b, page: 0, solved: false });
    if (!seen.includes(id)) seen.push(id);
    progress.gapOpened(id); bridgeHooks.onOpen(id);
    sfx.page(); buzz(8); draw();
    requestAnimationFrame(() => ui.bridge.classList.add('on'));
  },
  close() {
    sfx.tap(); stack.pop();
    if (stack.length) { draw(); return; }
    stopViz(); ui.bridge.classList.remove('on');
    // mark chips that were just learned, without re-rendering the card underneath
    $$('.gc', ui.app).forEach(c => { const id = c.dataset.g!; if (seen.includes(id) && !c.classList.contains('seen')) { c.classList.add('seen'); c.textContent = '✓ ' + content.bridge(id)!.title; } });
  },
  reset() { stack.length = 0; stopViz(); ui.bridge.classList.remove('on'); },
  key(e: KeyboardEvent) {
    if (e.key === 'Escape') { bridgeLayer.close(); return; }
    if (e.key === 'Enter' && !document.activeElement?.closest('.brg .bo,.brg .x')) { e.preventDefault(); $('#brn')?.click(); }
  },
};
function stopViz() { viz?.stop(); viz = null; }

function draw() {
  stopViz();
  const f = stack[stack.length - 1], b = f.b, n = b.pages.length, quiz = f.page >= n;
  let h = `<div class="brh"><button class="x" id="brx" aria-label="돌아가기">←</button><div><p class="tag">기초 다리${stack.length > 1 ? ' · 한 단계 더 아래' : ''}</p><h2>${esc(b.title)}</h2></div></div><div class="brb">`;
  if (!quiz) {
    if (b.viz) h += vizCanvas({ ...b.viz, minHeight: b.viz.minHeight ?? 96 }, 'brcv') + controlsHtml(b.controls, 'br', f.values);
    h += `<div class="steps">${b.pages.map((p, j) => `<p class="stp${j === f.page ? '' : ' hid'}">${rich(p.text)}</p>`).join('')}</div>`
      + `<div class="dots">${b.pages.map((_, j) => `<span class="dot${j === f.page ? ' on' : j < f.page ? ' seen' : ''}"></span>`).join('')}</div>`
      + gapsHtml(b.pages[f.page].bridges, '이것도 막히면');
  } else {
    f.order ??= shuffle(b.check.options.map((_, j) => j));
    h += `<p class="tag" style="margin-top:8px">확인 문제</p><p class="bqq">${rich(b.check.question)}</p>`
      + f.order.map(j => `<button class="bo" data-o="${j}">${rich(b.check.options[j].text)}</button>`).join('') + `<div id="bqf"></div>`;
  }
  const label = quiz ? (f.solved ? '이해했어요 · 돌아가기' : '답을 골라 보세요') : f.page < n - 1 ? `다음 (${f.page + 1}/${n})` : '확인 문제 풀기';
  h += `</div><div class="brf"><button class="btn teal" id="brn">${label}</button></div>`;
  ui.bridge.innerHTML = h;

  if (b.viz && !quiz) { viz = createViz($<HTMLCanvasElement>('#brcv', ui.bridge)!, b.viz); f.values = bindControls(ui.bridge, b.controls, viz, 'br'); }
  $('#brx', ui.bridge)!.onclick = bridgeLayer.close;
  $('#brn', ui.bridge)!.onclick = () => {
    if (!quiz) {
      f.page++; sfx.page(); buzz(6); draw();
      if (!RM) $('.brb', ui.bridge)!.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
      return;
    }
    if (f.solved) bridgeLayer.close(); else { toast('위에서 답을 하나 골라 보세요'); shake($('#brn', ui.bridge), 5); }
  };
  $$('.bo', ui.bridge).forEach(o => o.onclick = () => {
    if (f.solved) return;
    const opt = b.check.options[+o.dataset.o!], fb = $('#bqf', ui.bridge)!;
    if (opt.correct) {
      f.solved = true; o.classList.add('ok'); sfx.ok(2); buzz(25);
      const [x, y] = center(o); burst(x, y, 26, [C.teal, C.ok, C.gold, C.white], .9); stamp('이해 완료!', x, y);
      fb.className = 'bqf ok'; fb.innerHTML = `<b>맞아요!</b> ${rich(b.check.explain)}`;
      const bn = $('#brn', ui.bridge)!; bn.textContent = '이해했어요 · 돌아가기'; popEl(bn, 1.08);
    } else {
      o.classList.add('bad'); sfx.bad(); buzz([30, 30, 40]); noShake(o);
      fb.className = 'bqf bad'; fb.innerHTML = rich(opt.feedback ?? '다시 생각해 봐요.');
    }
  });
}

ui.app.addEventListener('click', e => { const g = (e.target as Element).closest<HTMLElement>('.gc'); if (g) { e.preventDefault(); bridgeLayer.open(g.dataset.g!); } });
