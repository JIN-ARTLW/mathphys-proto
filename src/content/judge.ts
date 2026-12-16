/**
 * Declarative answer checking (no code in content files).
 * Order: accepted answers → rules (in order) → the first chosen block that has its own mis/fb → otherwise.
 */
import type { JudgedPart, Rule, Template } from './schema';

export interface Verdict { ok: boolean; mis?: string; fb?: string; answer?: string }

const same = (a: string[], b: (string | null)[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function ruleMatches(r: Rule, sel: (string | null)[]): boolean {
  if (r.is && !same(r.is, sel)) return false;
  if (r.has && !sel.includes(r.has)) return false;
  if (r.firstNot && sel[0] === r.firstNot) return false;
  return true;
}

export function judge(p: JudgedPart, sel: (string | null)[]): Verdict {
  if (p.answers.some(a => same(a, sel))) return { ok: true };
  for (const r of p.rules) if (ruleMatches(r, sel)) return { ok: false, mis: r.mis, fb: r.fb };
  const b = sel.map(id => p.blocks.find(x => x.id === id)).find(x => x?.mis);
  if (b) return { ok: false, mis: b.mis, fb: b.fb };
  return { ok: false, mis: p.otherwise?.mis, fb: p.otherwise?.fb ?? '다시 한번 생각해 봐요.' };
}

export const slotCount = (t: Template) => t.reduce((n, it) => n + (it === 'slot' ? 1 : it === 'frac' || it === 'sqrtfrac' ? 2 : 0), 0);
