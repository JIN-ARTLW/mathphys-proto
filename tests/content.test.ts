import { describe, it, expect } from 'vitest';
import { buildContent } from '../scripts/build-content';
import { judge } from '../src/content/judge';
import type { Card } from '../src/content/schema';

const r = buildContent({ write: false });

describe('content', () => {
  it('passes validation', () => { expect(r.errors).toEqual([]); });
  it('every listed answer is accepted by its own card', () => {
    for (const l of Object.values(r.bundle!.lessons)) for (const c of l.cards as Card[]) {
      const parts = c.type === 'slots' || c.type === 'order' ? [c] : c.type === 'fix' ? [c.repair] : [];
      for (const p of parts) for (const a of p.answers) expect(judge(p, a).ok, `${l.id}/${c.id}`).toBe(true);
    }
  });
  it('every wrong block that has its own feedback can actually produce it', () => {
    for (const l of Object.values(r.bundle!.lessons)) for (const c of l.cards as Card[]) {
      if (c.type !== 'slots' || c.template.filter(t => t === 'slot').length !== 1 || c.answers[0].length !== 1) continue;
      for (const b of c.blocks) if (b.mis) expect(judge(c, [b.id]).ok, `${c.id}/${b.id}`).toBe(false);
    }
  });
});
