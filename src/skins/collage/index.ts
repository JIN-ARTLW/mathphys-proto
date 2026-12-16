import './collage.css';
import type { Skin } from '../types';
import { esc } from '../../core/dom';
import { FACES } from '../../ui/shell';

/* The plate is a printed picture: its colours are fixed and do not follow the dark theme. */
const PAPER = '#e4d9c4', INK = '#1f1c18', CORAL = '#e0603f', STONE = '#9a958c', OCHRE = '#c99a3a';

/** deterministic jitter so the torn edge looks the same on every render */
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
const torn = (pts: [number, number][], seed: number) => pts.flatMap(([x, y], i) => {
  const n = pts[i + 1]; if (!n) return [`${x},${y}`];
  return Array.from({ length: 5 }, (_, k) => {
    const t = k / 5, j = (rnd(seed + i * 7 + k) - .5) * 7;
    return `${(x + (n[0] - x) * t + j).toFixed(1)},${(y + (n[1] - y) * t + j * .6).toFixed(1)}`;
  });
}).join(' ');

const defs = (id: string) => `<defs>
  <filter id="${id}r" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
  <filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .12 0 0 0 0 .1 0 0 0 0 .08 0 0 0 .55 -.18"/></filter>
  <pattern id="${id}d" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".8" fill="${INK}" opacity=".6"/></pattern>
</defs>`;

/** cover plate: the lesson's spring and box, set as a collage */
const plate = () => {
  const coils = Array.from({ length: 15 }, (_, i) => `${46 + i * 11.4},${i % 2 ? 67 : 85}`).join(' ');
  const tear = torn([[340, 30], [318, 46], [306, 70], [288, 92], [276, 118], [262, 150]], 3);
  return `<svg viewBox="0 0 340 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs('cp')}
  <rect width="340" height="150" fill="${PAPER}"/>
  <rect x="14" y="28" width="78" height="30" fill="url(#cpd)"/>
  <circle cx="236" cy="74" r="58" fill="${CORAL}" filter="url(#cpr)"/>
  <circle cx="160" cy="132" r="104" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".6"/>
  <ellipse cx="118" cy="112" rx="66" ry="24" transform="rotate(-14 118 112)" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".6"/>
  <line x1="22" y1="120" x2="150" y2="120" stroke="${INK}" stroke-opacity=".4" stroke-width=".5"/>
  <circle cx="58" cy="120" r="1.8" fill="${INK}"/><circle cx="112" cy="120" r="1.8" fill="${INK}"/>
  <polygon points="340,150 ${tear} 262,150" fill="${STONE}"/>
  <polygon points="340,150 ${tear} 262,150" fill="${INK}" filter="url(#cpg)" opacity=".9"/>
  <line x1="236" y1="6" x2="236" y2="148" stroke="${INK}" stroke-width="1.3" stroke-dasharray="1 3.5" stroke-linecap="round"/>
  <line x1="40" y1="54" x2="40" y2="98" stroke="${INK}" stroke-width="2"/>
  ${[0, 1, 2, 3, 4].map(i => `<line x1="40" y1="${58 + i * 9}" x2="34" y2="${64 + i * 9}" stroke="${INK}" stroke-width=".8"/>`).join('')}
  <polyline points="40,76 ${coils} 214,76" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
  <rect x="214" y="56" width="40" height="40" fill="${STONE}"/>
  <rect x="214" y="56" width="40" height="40" fill="${INK}" filter="url(#cpg)"/>
  <circle cx="228" cy="72" r="2.2" fill="${INK}"/><circle cx="240" cy="72" r="2.2" fill="${INK}"/>
  <rect x="246" y="86" width="34" height="34" fill="none" stroke="${INK}" stroke-width="1.1"/>
  <path d="M258 44 H200 m7 -5 l-7 5 l7 5" fill="none" stroke="${INK}" stroke-width="1.2"/>
  <text x="262" y="48" font-family="Instrument Serif,serif" font-style="italic" font-size="15" fill="${INK}">F</text>
  <circle cx="306" cy="112" r="11" fill="${OCHRE}"/>
  <text x="66" y="114" font-family="Instrument Serif,serif" font-style="italic" font-size="15" fill="${INK}">F = −kx</text>
  <rect width="340" height="150" fill="${INK}" filter="url(#cpg)" opacity=".35"/>
</svg>`;
};

/** result: a rough coral disc with an orbit and the score in italic serif */
const badge = (big: string, small: string, win: boolean) => `<svg viewBox="0 0 120 120" class="badge" aria-hidden="true">${defs('rb')}
  <circle cx="60" cy="60" r="56" fill="none" stroke="var(--ink)" stroke-opacity=".35" stroke-width=".6"/>
  <ellipse cx="60" cy="60" rx="58" ry="20" transform="rotate(-24 60 60)" fill="none" stroke="var(--ink)" stroke-opacity=".3" stroke-width=".6"/>
  <circle cx="60" cy="60" r="40" fill="${win ? CORAL : STONE}" filter="url(#rbr)"/>
  <circle cx="60" cy="60" r="40" fill="${INK}" filter="url(#rbg)" opacity=".6"/>
  <circle cx="96" cy="90" r="7" fill="${OCHRE}"/>
  <line x1="60" y1="2" x2="60" y2="118" stroke="var(--ink)" stroke-width="1" stroke-dasharray="1 3" stroke-linecap="round"/>
  <text x="60" y="${small ? 64 : 66}" text-anchor="middle" font-family="Instrument Serif,serif" font-style="italic" font-size="${big.length > 4 ? 20 : 34}" fill="${INK}">${big}</text>
  ${small ? `<text x="60" y="78" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="7" letter-spacing="2" fill="${INK}">${small}</text>` : ''}
</svg>`;

const two = (n: number) => String(n).padStart(2, '0');

export const collage: Skin = {
  id: 'collage', label: '콜라주',
  cover: (u, st) => {
    const no = two(+(u.tag.match(/(\d+)\s*단원/)?.[1] ?? 1));
    return `<div class="ed">
     <p class="cap"><b>${esc(u.tag.split('·')[0].trim())}</b><span>· N° ${no}</span></p>
     <h1>${esc(u.title)}${u.en ? `<em>${esc(u.en)}<i></i></em>` : '<i></i>'}</h1>
     <figure class="plate"><figcaption class="cap"><span>Fig. ${no} / ${esc(u.title)}</span><span>Plate N° ${two(st.lessons)}</span></figcaption>${plate()}</figure>
     <div class="stats">
       <span class="stat"><b>${st.xp}</b>획득<br>XP</span>
       <span class="stat"><b>${st.streak}</b>연속<br>일</span>
       <span class="stat"><b>${st.minutes}</b>전체<br>분</span>
       ${st.mute}
     </div>
   </div>`;
  },
  result: (win, xp) => win ? badge(`+${xp}`, 'XP', true) : badge(FACES.sad, '', false),
};
