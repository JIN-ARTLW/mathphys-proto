/**
 * One lesson run: the card queue, hearts, XP, combo, and what went wrong.
 * Pure logic with no DOM, so it is unit-tested (tests/session.test.ts).
 */
import type { Card, Lesson } from '../content/schema';

export const RULES = { hearts: 5, xp: 10, bossXp: 30, comboBonus: 2, comboCap: 5 };

export class Session {
  queue: Card[];
  readonly total: number;
  hearts = RULES.hearts;
  xp = 0; combo = 0; maxCombo = 0; right = 0; tries = 0; done = 0;
  /** misconceptions shown this run (first time each) */
  mis: { tag: string; fb: string }[] = [];
  /** bridges opened this run */
  gaps: string[] = [];
  /** fix cards: 0 = find the wrong line, 1 = repair it */
  phase = 0;
  readonly startedAt = Date.now();

  constructor(readonly lesson: Lesson, startAt?: string) {
    const i = startAt ? Math.max(0, lesson.cards.findIndex(c => c.id === startAt)) : 0;
    this.queue = lesson.cards.slice(i);
    this.total = this.queue.length;
  }
  get card(): Card { return this.queue[0]; }
  get accuracy() { return this.tries ? Math.round(this.right / this.tries * 100) : 100; }
  get progress() { return this.done / this.total; }

  /** concept card read to the end */
  understood() { this.done++; }
  /** returns XP gained */
  correct(boss = false): number {
    this.tries++; this.right++; this.done++; this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const gain = (boss ? RULES.bossXp : RULES.xp) + Math.min(this.combo - 1, RULES.comboCap) * RULES.comboBonus;
    this.xp += gain;
    return gain;
  }
  /** returns true the first time this misconception appears */
  wrong(mis?: string, fb?: string): boolean {
    this.tries++; this.combo = 0; this.hearts--;
    if (mis && !this.mis.some(m => m.tag === mis)) { this.mis.push({ tag: mis, fb: fb ?? '' }); return true; }
    return false;
  }
  gapOpened(id: string) { if (!this.gaps.includes(id)) this.gaps.push(id); }
  /** move on; a wrong card goes to the back of the queue */
  advance(ok: boolean): 'next' | 'win' | 'lose' {
    const c = this.queue.shift()!; this.phase = 0;
    if (!ok) this.queue.push(c);
    if (this.hearts <= 0) return 'lose';
    return this.queue.length ? 'next' : 'win';
  }
}
