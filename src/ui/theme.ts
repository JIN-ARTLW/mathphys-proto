/**
 * Design tokens for canvas and effects. CSS (src/styles/tokens.css) is the single source:
 * this reads the resolved colours, so a new skin or the dark theme needs no TS changes.
 */
const cache = new Map<string, string>();
let probe: HTMLElement | null = null;
function tok(name: string): string {
  let v = cache.get(name);
  if (v) return v;
  probe ??= Object.assign(document.createElement('i'), { hidden: true });
  if (!probe.isConnected) document.body.appendChild(probe);
  probe.style.color = `var(${name})`;
  v = getComputedStyle(probe).color;
  cache.set(name, v);
  return v;
}
const clear = () => cache.clear();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', clear);
new MutationObserver(clear).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });

const T = (n: string) => ({ get: () => tok(n), enumerable: true });
/** resolved token colours, e.g. C.brand → "rgb(39, 66, 216)" */
export const C = Object.defineProperties({} as Record<'ink' | 'mut' | 'sub' | 'line' | 'soft' | 'brand' | 'brandD' | 'accent' | 'accentD' | 'accentInk' | 'gold' | 'ok' | 'okInk' | 'bad' | 'teal' | 'curve' | 'curve2' | 'eye' | 'white' | 'tint', string>, {
  ink: T('--ink'), mut: T('--grid'), sub: T('--mut'), line: T('--line'), soft: T('--soft'),
  brand: T('--brand'), brandD: T('--brand-d'), accent: T('--accent'), accentD: T('--accent-d'), accentInk: T('--accent-ink'),
  gold: T('--gold'), ok: T('--ok'), okInk: T('--ok-ink'), bad: T('--bad'), teal: T('--teal'),
  curve: T('--curve'), curve2: T('--curve2'), eye: T('--eye'), white: T('--white'), tint: T('--tint'),
});
