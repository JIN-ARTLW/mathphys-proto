/** Flat vector pictures used by screens (album sleeve, records). Colours come from tokens. */

/** a vinyl record; `spin` wraps the grooves + shine so CSS can rotate it */
export const discSvg = (label = '', sub = '', spin = false) => `
<svg viewBox="0 0 100 100" aria-hidden="true" class="${spin ? 'rec' : 'disc'}">
  <circle cx="50" cy="50" r="49" fill="#141414" stroke="var(--edge)" stroke-width="1.2"/>
  <g class="${spin ? 'spin' : ''}">
    ${[44, 40, 36, 32, 28].map(r => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#2b2b2b" stroke-width=".8"/>`).join('')}
    <path d="M50 50 L14 22 A46 46 0 0 1 30 9 Z" fill="#fff" opacity=".09"/>
    <path d="M50 50 L86 78 A46 46 0 0 1 70 91 Z" fill="#fff" opacity=".05"/>
  </g>
  <circle cx="50" cy="50" r="19" fill="var(--gold)"/>
  <circle cx="50" cy="50" r="19" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/>
  ${label ? `<text x="50" y="${sub ? 46 : 54}" text-anchor="middle" font-family="Black Han Sans,sans-serif" font-size="${label.length > 4 ? 8 : 11}" fill="var(--gold-ink)">${label}</text>` : ''}
  ${sub ? `<text x="50" y="60.5" text-anchor="middle" font-family="IBM Plex Sans KR,sans-serif" font-weight="700" font-size="5.5" fill="var(--gold-ink)">${sub}</text>` : ''}
  <circle cx="50" cy="50" r="1.8" fill="var(--bg)"/>
</svg>`;

/** sleeve artwork: a spring pulling the box (the same box as in the lessons), on the sleeve colour */
export const sleeveSvg = () => {
  const zig = Array.from({ length: 11 }, (_, i) => `${18 + i * 10},${i % 2 ? 72 : 100}`).join(' ');
  return `
<svg viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <circle cx="262" cy="20" r="110" fill="#000" opacity=".14"/>
  <circle cx="262" cy="20" r="62" fill="#fff" opacity=".07"/>
  <line x1="190" y1="14" x2="190" y2="150" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 7"/>
  <rect x="4" y="50" width="10" height="72" rx="3" fill="#fff" opacity=".85"/>
  <polyline points="14,86 ${zig} 132,86 150,86" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="150" y="60" width="62" height="62" rx="12" fill="var(--accent-d)"/>
  <rect x="150" y="54" width="62" height="62" rx="12" fill="var(--accent)"/>
  <rect x="150" y="54" width="62" height="10" rx="5" fill="#fff" opacity=".22"/>
  <circle cx="172" cy="74" r="4" fill="var(--eye)"/><circle cx="190" cy="74" r="4" fill="var(--eye)"/>
  <path d="M210 36 h-52 m12 -9 l-12 9 l12 9" fill="none" stroke="var(--gold)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
};
