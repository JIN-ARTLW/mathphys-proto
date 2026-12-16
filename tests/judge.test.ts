import { describe, it, expect } from 'vitest';
import { judge, slotCount } from '../src/content/judge';
import type { JudgedPart } from '../src/content/schema';

const part = (o: Partial<JudgedPart>): JudgedPart => ({
  blocks: [{ id: 'a', tex: 'a' }, { id: 'b', tex: 'b', mis: 'B오개념', fb: 'b는 아니에요' }, { id: 'c', tex: 'c' }],
  answers: [['a', 'c']], answer: 'a c', rules: [], hints: [], explain: '좋아요', bridges: [], ...o,
});

describe('judge', () => {
  it('accepts any listed answer', () => {
    const p = part({ answers: [['a', 'c'], ['c', 'a']] });
    expect(judge(p, ['a', 'c']).ok).toBe(true);
    expect(judge(p, ['c', 'a']).ok).toBe(true);
  });
  it('rules come first, in order', () => {
    const p = part({ rules: [{ is: ['c', 'a'], mis: '순서', fb: '뒤집혔어요' }, { has: 'b', mis: 'R2', fb: 'x' }] });
    expect(judge(p, ['c', 'a'])).toMatchObject({ ok: false, mis: '순서' });
    expect(judge(p, ['b', 'a'])).toMatchObject({ mis: 'R2' });
  });
  it('firstNot rule', () => {
    const p = part({ rules: [{ firstNot: 'a', mis: '시작', fb: '처음은 a' }] });
    expect(judge(p, ['c', 'c']).mis).toBe('시작');
  });
  it('falls back to the chosen block, then otherwise', () => {
    expect(judge(part({}), ['b', 'c'])).toMatchObject({ mis: 'B오개념', fb: 'b는 아니에요' });
    expect(judge(part({ otherwise: { mis: '기타', fb: '음' } }), ['c', 'c'])).toMatchObject({ mis: '기타' });
    expect(judge(part({}), ['c', 'c']).fb).toBeTruthy();
  });
  it('counts slots in templates', () => {
    expect(slotCount(['slot', { tex: 'x' }, 'frac', 'sqrtfrac'])).toBe(5);
  });
});
