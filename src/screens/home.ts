/** Home: the course path built from content/course-*.yaml. A lesson unlocks when the one before it is done. */
import { content } from '../content';
import { progress } from '../core/progress';
import { esc } from '../core/dom';
import { sound, sfx } from '../fx/audio';
import { ui, fit, setPrimary, showFooter, FACES } from '../ui/shell';
import { bridgeLayer, useSeenList } from '../ui/bridge';
import { router } from './router';
import { lessonScreen } from './lesson';

const OFFSETS = [0, 56, -10, -60, 30, -40];

export function homeScreen() {
  bridgeLayer.reset(); useSeenList([]);
  ui.header.classList.add('hide'); ui.sheet.className = 'sheet';
  const p = progress.get();
  const course = content.courses()[0];
  // flatten lessons; the first playable lesson that is not done yet is "current"
  const all = course.units.flatMap(u => u.lessons.map((l, i) => ({ ...l, unit: u, i })));
  let unlocked = true, cur: string | null = null;
  const nodes = all.map(l => {
    const has = content.hasLesson(l.id), done = progress.isDone(l.id), open = has && unlocked;
    if (open && !done && !cur) cur = l.id;
    if (!done) unlocked = false;
    return { ...l, open, done, has };
  });
  const target = cur ?? nodes.filter(n => n.open).pop()?.id ?? null;
  const unit = (nodes.find(n => n.id === target) ?? nodes[0]).unit;

  ui.main.innerHTML = `<div class="home"><p class="tag">${esc(unit.tag)}</p><h1>${esc(unit.title)}</h1><p class="sub">짧은 개념 → 블록으로 식 만들기 → 눈으로 확인</p>
   <div class="stats"><span class="chip"><b>연속 ${p.streak}일</b></span><span class="chip"><i>${p.xp} XP</i></span><button class="chip" id="mute">${sound.muted ? '소리 꺼짐' : '소리 켜짐'}</button></div>
   <div class="say" style="justify-content:center;margin-top:16px"><span class="face" id="face">${FACES.idle}</span><div class="bub" style="flex:0 1 auto;text-align:left">${target ? `${esc(content.lesson(target)!.title)} · ${content.lesson(target)!.minutes ?? 10}분쯤 걸려요. 모르는 건 힌트를 눌러요!` : '준비된 레슨을 다 끝냈어요!'}</div></div>
   <div class="path">${nodes.filter(n => n.unit === unit).map(n => {
     const label = n.short ?? String(n.i + 1), isCur = n.id === target;
     return `<div class="nd${n.open ? ' on' : ''}" style="transform:translateX(${OFFSETS[n.i % OFFSETS.length]}px)"><button class="node${isCur ? ' cur' : n.open ? '' : ' lock'}" data-l="${n.id}" ${n.open ? '' : 'tabindex="-1" aria-disabled="true"'} aria-label="${esc(n.title)}">${n.done ? '✓' : esc(label)}</button><span class="nl">${esc(n.title)}${n.has ? '' : ' · 준비 중'}</span></div>`;
   }).join('')}</div>
   <p class="note">프로토타입 · 준비된 레슨만 플레이할 수 있어요</p></div>`;
  showFooter(true); setPrimary(target ? '레슨 시작' : '복습하기', 'pur');
  fit();

  const start = (id: string) => { sound.unlock(); sfx.click(); lessonScreen(id); };
  ui.main.querySelectorAll<HTMLButtonElement>('.node').forEach(b => { if (!b.classList.contains('lock')) b.onclick = () => start(b.dataset.l!); });
  (ui.main.querySelector('#mute') as HTMLButtonElement).onclick = e => {
    sound.setMuted(!sound.muted); (e.target as HTMLElement).textContent = sound.muted ? '소리 꺼짐' : '소리 켜짐';
    if (!sound.muted) { sound.unlock(); sfx.tap(); }
  };
  router.go({ primary: () => start(target ?? nodes.find(n => n.open)!.id) });
}
