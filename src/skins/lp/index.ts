import './lp.css';
import type { Skin } from '../types';
import { esc } from '../../core/dom';
import { FACES } from '../../ui/shell';
import { discSvg, sleeveSvg } from './art';

export const lp: Skin = {
  id: 'lp', label: 'LP 가게',
  cover: (u, st) => `<div class="album"${u.color ? ` style="--sleeve:${u.color}"` : ''}>
     ${discSvg(esc(u.title.slice(0, 4)), esc(u.tag.split('·').pop()!.trim()))}
     <div class="sleeve">${sleeveSvg()}<h1>${esc(u.title)}</h1><p class="sub">${esc(u.tag)}</p></div>
     <div class="price"><b>${st.xp}</b><small>XP</small></div>
   </div>
   <div class="meta"><span>연속 <b>${st.streak}일</b></span><span>·</span><span>${st.lessons}개 레슨 · ${st.minutes}분</span>${st.mute}</div>`,
  result: (win, xp) => discSvg(win ? `+${xp}` : FACES.sad, win ? 'XP' : '', win),
};
