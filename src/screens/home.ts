/**
 * Home: each unit is an album, each lesson a track (content/course-*.yaml).
 * A lesson unlocks when the one before it is done.
 */
import { content } from '../content';
import { progress } from '../core/progress';
import { esc } from '../core/dom';
import { sound, sfx } from '../fx/audio';
import { ui, fit, setPrimary, showFooter } from '../ui/shell';
import { bridgeLayer, useSeenList } from '../ui/bridge';
import { skin } from '../skins';
import { router } from './router';
import { lessonScreen } from './lesson';

export function homeScreen() {
  bridgeLayer.reset(); useSeenList([]);
  ui.header.classList.add('hide'); ui.sheet.className = 'sheet';
  const p = progress.get();
  const course = content.courses()[0];
  // flatten lessons; the first playable lesson that is not done yet is "current"
  const all = course.units.flatMap(u => u.lessons.map((l, i) => ({ ...l, unit: u, i })));
  let unlocked = true, cur: string | null = null;
  const tracks = all.map(l => {
    const lesson = content.lesson(l.id), done = progress.isDone(l.id), open = !!lesson && unlocked;
    if (open && !done && !cur) cur = l.id;
    if (!done) unlocked = false;
    return { ...l, open, done, has: !!lesson, minutes: lesson?.minutes };
  });
  const target = cur ?? tracks.filter(t => t.open).pop()?.id ?? null;
  const unit = (tracks.find(t => t.id === target) ?? tracks[0]).unit;
  const mine = tracks.filter(t => t.unit === unit);
  const total = mine.reduce((n, t) => n + (t.minutes ?? 0), 0);

  const state = (t: typeof tracks[number]) =>
    t.done ? '✓ 완료' : t.id === target ? '▶ 재생' : !t.has ? '준비 중' : !t.open ? '잠김' : `${t.minutes ?? '?'}분`;

  ui.main.innerHTML = `<div class="home">
   ${skin().cover(unit, { xp: p.xp, streak: p.streak, lessons: mine.length, minutes: total, mute: `<button id="mute">${sound.muted ? '소리 꺼짐' : '소리 켜짐'}</button>` })}
   <ol class="tracks">${mine.map(t => {
     const cls = t.done ? ' done' : t.id === target ? ' cur' : t.open ? '' : ' lock';
     return `<li><button class="trk${cls}" data-l="${t.id}" ${t.open ? '' : 'tabindex="-1" aria-disabled="true"'}><span class="no">${esc(t.short ?? String(t.i + 1))}</span><span class="nm">${esc(t.title)}</span><span class="st">${state(t)}</span></button></li>`;
   }).join('')}</ol>
   <p class="note">프로토타입 · 준비된 레슨만 들을 수 있어요</p></div>`;
  showFooter(true); setPrimary(target ? '레슨 시작' : '복습하기', '');
  fit();

  const start = (id: string) => { sound.unlock(); sfx.click(); lessonScreen(id); };
  ui.main.querySelectorAll<HTMLButtonElement>('.trk').forEach(b => { if (!b.classList.contains('lock')) b.onclick = () => start(b.dataset.l!); });
  (ui.main.querySelector('#mute') as HTMLButtonElement).onclick = e => {
    sound.setMuted(!sound.muted); (e.target as HTMLElement).textContent = sound.muted ? '소리 꺼짐' : '소리 켜짐';
    if (!sound.muted) { sound.unlock(); sfx.tap(); }
  };
  router.go({ primary: () => start(target ?? tracks.find(t => t.open)!.id) });
}
