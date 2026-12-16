import { C } from '../ui/theme';
/** Lesson screen: shows one card at a time from the Session and turns card outcomes into game feel. */
import { content } from '../content';
import { Session } from '../core/session';
import { progress } from '../core/progress';
import { createCard, type CardView, type Outcome } from '../cards';
import { rich } from '../math/tex';
import { $, center, sleep, RM } from '../core/dom';
import { sfx, sound } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { burst, ring, stamp, shake, noShake, vignette, popEl, floatTxt, toast, coinsTo } from '../fx/juice';
import { ui, fit, tighten, face, FACES, setPrimary, showFooter, enterAnim } from '../ui/shell';
import { bridgeLayer, bridgeHooks, gapsHtml, useSeenList } from '../ui/bridge';
import { router } from './router';
import { homeScreen } from './home';
import { resultScreen } from './result';

export function lessonScreen(lessonId: string, startCard?: string) {
  const lesson = content.lesson(lessonId);
  if (!lesson) { homeScreen(); return; }
  const s = new Session(lesson, startCard);
  let view: CardView | null = null, busy = false, hint = 0, tutorialShown = false, xpShown = 0;
  bridgeLayer.reset(); useSeenList(s.gaps);
  bridgeHooks.onOpen = id => s.gapOpened(id);

  ui.header.classList.remove('hide'); $('#xpc')!.textContent = '0 XP';
  const header = () => {
    $('#hearts')!.textContent = '♥ ' + s.hearts;
    $('#bar')!.style.width = s.progress * 100 + '%';
    const c = $('#combo')!; c.textContent = s.combo >= 2 ? '콤보 ' + s.combo : '';
    c.classList.toggle('on', s.combo >= 2); c.classList.toggle('hot', s.combo >= 5); $('#barw')!.classList.toggle('fire', s.combo >= 3);
  };

  function render() {
    view?.stop(); busy = false; hint = 0;
    ui.sheet.className = 'sheet'; ui.sheet.innerHTML = ''; showFooter(true);
    const card = s.card, boss = card.type === 'order' && card.boss;
    const firstBlocks = card.type !== 'concept' && !(card.type === 'fix' && s.phase === 0) && !tutorialShown;
    if (firstBlocks) tutorialShown = true;
    view = createCard(card, { phase: s.phase, firstBlocks, boss });
    setPrimary(...view.primary);
    ui.main.innerHTML = `<div class="top${boss ? ' bossr' : ''}"><p class="tag${card.type === 'concept' ? ' new' : ''}">${card.tag}</p>${boss ? '<span class="hp"><i id="hp"></i></span>' : ''}${view.hints.length ? `<button class="hintb" id="hintb">힌트 0/${view.hints.length}</button>` : ''}</div>`
      + `<div class="say"><span class="face" id="face">${view.face ?? FACES.idle}</span><div class="bub">${rich(view.prompt)}</div></div>`
      + (view.hints.length ? '<div id="hints"></div>' : '') + view.body;
    ui.main.scrollTop = 0; fit();
    view.mount(ui.main); fit();
    const hb = $('#hintb'); if (hb) hb.onclick = showHint;
    enterAnim(ui.main);
    if (boss) setTimeout(() => { sfx.boss(); buzz([40, 30, 70]); shake(ui.app, 12); floatTxt('보스전!', innerWidth / 2, innerHeight * .38, 'bossf', 1300); }, 250);
  }
  function showHint() {
    if (busy || !view) return;
    const hs = view.hints; if (hint >= hs.length) { toast('힌트를 다 봤어요'); return; }
    const i = hint++;
    $('#hints')!.innerHTML = `<div class="hintbox pop"><b>힌트 ${i + 1}</b>${rich(hs[i])}</div>`;
    $('#hintb')!.textContent = `힌트 ${hint}/${hs.length}`; tighten(); face(FACES.hint); sfx.page(); buzz(8);
  }

  async function primary() {
    if (busy || bridgeLayer.isOpen() || !view) return;
    sound.unlock();
    const out = view.submit();
    await handle(out);
  }
  async function handle(out: Outcome) {
    switch (out.kind) {
      case 'step': sfx.page(); buzz(6); return;
      case 'nudge': toast(out.msg); shake(ui.primary, 6); sfx.tap(); buzz(15); return;
      case 'understood': {
        busy = true; s.understood(); header(); sfx.snap(2);
        const [x, y] = center(ui.primary); burst(x, y - 30, 16, undefined, .7); popEl($('#bar'), 1.1);
        await sleep(200); next(true); return;
      }
      case 'found': busy = true; await sleep(920); s.phase = 1; render(); return;
      case 'verdict': return verdict(out);
    }
  }
  async function verdict(out: Extract<Outcome, { kind: 'verdict' }>) {
    busy = true; sfx.click();
    const card = s.card, boss = card.type === 'order' && card.boss, ok = out.verdict.ok;
    const zone = $('#zone') ?? ui.main;
    view!.showResult?.(ok, out.chosen);
    if (ok) {
      sfx.thump(); buzz(35);
      if (!RM) { zone.classList.add('flash'); zone.style.transform = 'scale(1.1)'; }
      await sleep(130); zone.classList.remove('flash'); zone.style.transform = '';
      const gain = s.correct(boss);
      sfx.ok(s.combo);
      const [x, y] = center(zone); burst(x, y, boss ? 80 : 36, undefined, boss ? 1.6 : 1.1); ring(x, y, C.ok, zone.offsetWidth);
      stamp(boss ? '격파!' : ['정답!', '좋아요!', '완벽!'][Math.random() * 3 | 0], x, y); shake(ui.app, boss ? 14 : 7);
      face(s.combo >= 3 ? FACES.party : FACES.happy); header(); if (s.combo >= 2) popEl($('#combo'), 2);
      const xpc = $('#xpc')!;
      coinsTo(zone, xpc, gain, (add, i) => { xpShown += add; xpc.textContent = xpShown + ' XP'; sfx.coin(i); popEl(xpc, 1.25); });
      if (boss) { const hp = $('#hp'); if (hp) hp.style.width = '0%'; setTimeout(() => { sfx.win(); burst(innerWidth / 2, innerHeight * .3, 70, undefined, 1.7); }, 450); }
      await sleep(380);
    } else {
      sfx.bad(); buzz([40, 30, 60]); vignette(); noShake(zone); shake(ui.app, 6);
      if (s.wrong(out.verdict.mis, out.verdict.fb) && out.verdict.mis) progress.misShown(out.verdict.mis);
      face(FACES.sad);
      const hs = $('#hearts')!; const [x, y] = center(hs); floatTxt('−1 ♥', x, y + 30, 'hf', 900);
      if (!RM) hs.animate([{ transform: 'scale(1.6) rotate(-14deg)' }, { transform: 'scale(.8) rotate(8deg)' }, { transform: 'none' }], { duration: 450 });
      header(); await sleep(250);
    }
    openSheet(ok, ok ? out.explain : (out.verdict.fb ?? '다시 한번 생각해 봐요.'), out.answer, out.bridges);
  }
  function openSheet(ok: boolean, text: string, answer: string, bridges: string[]) {
    const title = ok ? ['정답!', '완벽해요!', '좋아요!'][Math.random() * 3 | 0] : '아쉬워요';
    ui.sheet.className = 'sheet ' + (ok ? 'ok' : 'bad');
    ui.sheet.innerHTML = `<h3><span class="face">${ok ? FACES.happy : FACES.sad}</span>${title}${ok && s.combo >= 2 ? `<em>콤보 ${s.combo}</em>` : ''}</h3>`
      + (ok ? `<p>${rich(text)}</p>` : `<p><b>왜 틀렸을까?</b> ${rich(text)}</p><p><b>정답</b> ${rich(answer)}</p>${gapsHtml(bridges, '기초부터 보기')}<p class="small">이 문제는 레슨 끝에 한 번 더 나와요</p>`)
      + `<button class="btn${ok ? '' : ' bad'}" id="cont">계속</button>`;
    sfx.whoosh();
    requestAnimationFrame(() => { ui.sheet.classList.add('on'); showFooter(false); });
    $('#cont', ui.sheet)!.onclick = () => next(ok);
  }
  function next(ok: boolean) {
    sfx.tap();
    const r = s.advance(ok);
    if (r === 'next') { header(); render(); return; }
    view?.stop(); view = null;
    resultScreen(s, r === 'win');
  }

  $('#quit')!.onclick = () => { sfx.tap(); homeScreen(); };
  router.go({
    primary,
    key(e) {
      if (e.key === 'Enter') {
        const c = $('#cont', ui.sheet);
        if (ui.sheet.classList.contains('on') && c) { e.preventDefault(); c.click(); }
        else if (document.activeElement === document.body || document.activeElement === ui.primary) { e.preventDefault(); primary(); }
        return;
      }
      const n = parseInt(e.key, 10);
      if (!n || busy || ui.sheet.classList.contains('on')) return;
      view?.key?.(n);
    },
    leave() { view?.stop(); view = null; bridgeLayer.reset(); },
  });
  header(); render();
}
