import { describe, it, expect } from 'vitest';
import { Session, RULES } from '../src/core/session';
import type { Lesson } from '../src/content/schema';

const lesson: Lesson = { id: 't', title: 't', cards: ['a', 'b', 'c'].map(id => ({ id, type: 'concept', tag: '', prompt: 'p', controls: [], gloss: [], steps: [{ text: 's', bridges: [] }] })) as any };

describe('Session', () => {
  it('can start at a card', () => {
    const s = new Session(lesson, 'b');
    expect(s.card.id).toBe('b'); expect(s.total).toBe(2);
  });
  it('wrong cards go to the back and cost a heart', () => {
    const s = new Session(lesson);
    s.wrong('m', 'fb'); expect(s.advance(false)).toBe('next');
    expect(s.queue.map(c => c.id)).toEqual(['b', 'c', 'a']);
    expect(s.hearts).toBe(RULES.hearts - 1);
  });
  it('records each misconception once', () => {
    const s = new Session(lesson);
    expect(s.wrong('m', 'x')).toBe(true); expect(s.wrong('m', 'x')).toBe(false);
    expect(s.mis).toHaveLength(1);
  });
  it('combo raises XP, with a cap', () => {
    const s = new Session(lesson);
    const gains = Array.from({ length: 8 }, () => s.correct());
    expect(gains[0]).toBe(RULES.xp);
    expect(gains[1]).toBe(RULES.xp + RULES.comboBonus);
    expect(gains[7]).toBe(RULES.xp + RULES.comboCap * RULES.comboBonus);
    expect(s.maxCombo).toBe(8);
  });
  it('wins when the queue empties, loses at 0 hearts', () => {
    const s = new Session(lesson);
    s.understood(); s.advance(true); s.understood(); s.advance(true); s.understood();
    expect(s.advance(true)).toBe('win');
    const l = new Session(lesson);
    for (let i = 0; i < RULES.hearts - 1; i++) { l.wrong(); expect(l.advance(false)).toBe('next'); }
    l.wrong(); expect(l.advance(false)).toBe('lose');
  });
});
