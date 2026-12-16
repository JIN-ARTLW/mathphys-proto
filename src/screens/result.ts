/** End of a lesson: stats, misconceptions caught, basics filled in. */
import type { Session } from '../core/session';
import { progress } from '../core/progress';
import { content } from '../content';
import { rich } from '../math/tex';
import { $$, RM, esc } from '../core/dom';
import { sfx } from '../fx/audio';
import { buzz } from '../fx/haptics';
import { burst, popEl } from '../fx/juice';
import { ui, fit, setPrimary, showFooter, FACES } from '../ui/shell';
import { router } from './router';
import { homeScreen } from './home';
import { lessonScreen } from './lesson';

export function resultScreen(s: Session, win: boolean) {
  ui.sheet.className = 'sheet'; ui.header.classList.add('hide');
  const streak = win ? progress.finishLesson(s.lesson.id, s.xp, s.accuracy) : progress.get().streak;
  const sec = Math.round((Date.now() - s.startedAt) / 1000);
  ui.main.innerHTML = `<div class="res"><p class="big" id="face">${win ? FACES.party : FACES.sad}</p><h1>${win ? '레슨 완료!' : '하트가 다 떨어졌어요'}</h1><p class="sub">${win ? `연속 ${streak}일째예요` : '아래 오개념을 한 번 읽고 다시 도전해요'}</p>
   <div class="grid"><div class="stt"><small>획득 XP</small><span data-n="${s.xp}">0</span></div><div class="stt"><small>정확도</small><span data-n="${s.accuracy}" data-u="%">0</span></div><div class="stt"><small>최대 콤보</small><span data-n="${s.maxCombo}">0</span></div><div class="stt"><small>걸린 시간</small><span>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</span></div></div>
   ${s.mis.length ? `<div class="mis"><h2>이번에 잡아낸 오개념</h2><ul>${s.mis.map(m => `<li><b>${esc(m.tag)}</b> · ${rich(m.fb)}</li>`).join('')}</ul></div>` : `<div class="mis"><h2>오개념 0개</h2><p style="margin:0;font-size:14.5px">한 번도 안 틀렸어요. 다음 레슨으로 가도 좋아요.</p></div>`}
   ${s.gaps.length ? `<div class="gapb"><h2>이번에 메운 기초 ${s.gaps.length}개</h2><p>${s.gaps.map(id => esc(content.bridge(id)?.short ?? id)).join(' · ')}</p></div>` : ''}
   <button class="btn ghost" id="homeb">처음으로</button></div>`;
  showFooter(true); setPrimary('다시 하기', win ? '' : 'bad'); fit();
  (ui.main.querySelector('#homeb') as HTMLButtonElement).onclick = () => { sfx.tap(); homeScreen(); };
  if (win) { sfx.win(); buzz([30, 50, 30, 50, 80]); setTimeout(() => burst(innerWidth / 2, innerHeight * .25, 90, undefined, 1.7), 150); } else sfx.bad();
  // count-up numbers
  $$('[data-n]', ui.main).forEach((e, i) => {
    const n = +e.dataset.n!, u = e.dataset.u ?? '';
    if (RM || !n) { e.textContent = n + u; return; }
    let k = 0; const steps = 18;
    setTimeout(() => { const iv = setInterval(() => { k++; e.textContent = Math.round(n * k / steps) + u; if (k % 3 === 0) sfx.tick(); if (k >= steps) { clearInterval(iv); popEl(e, 1.4); sfx.snap(i); } }, 40); }, 300 + i * 260);
  });
  router.go({ primary: () => { sfx.click(); lessonScreen(s.lesson.id); } });
}
