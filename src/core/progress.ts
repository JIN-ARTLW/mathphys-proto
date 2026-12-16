/**
 * Long-term learner record: XP, streak, finished lessons, and the "gap map"
 * (which basics they had to open, which misconceptions they showed).
 * Everything the review system will need later is collected here.
 */
import { storage } from './storage';

export interface ProgressData {
  v: 1;
  xp: number;
  streak: number;
  last: string;                                    // yyyy-m-d of the last finished lesson
  lessons: Record<string, { done: number; best: number; at: string }>;   // runs finished, best accuracy %
  gaps: Record<string, number>;                    // bridge id → times opened
  mis: Record<string, number>;                     // misconception → times shown
}

const KEY = 'progress';
const day = (off = 0) => { const d = new Date(); d.setDate(d.getDate() - off); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

function load(): ProgressData {
  const p = storage.get<ProgressData | null>(KEY, null);
  if (p && p.v === 1) return p;
  // migrate the prototype's loose keys
  return { v: 1, xp: storage.get('xp', 0), streak: storage.get('streak', 0), last: storage.get('last', ''), lessons: {}, gaps: storage.get('gaps', {}), mis: {} };
}
let data = load();
const save = () => storage.set(KEY, data);

export const progress = {
  get: () => data,
  gapOpened(id: string) { data.gaps[id] = (data.gaps[id] ?? 0) + 1; save(); },
  misShown(tag: string) { data.mis[tag] = (data.mis[tag] ?? 0) + 1; save(); },
  /** returns the streak after this lesson */
  finishLesson(id: string, xp: number, accuracy: number): number {
    const today = day();
    if (data.last !== today) { data.streak = data.last === day(1) ? data.streak + 1 : 1; data.last = today; }
    data.xp += xp;
    const prev = data.lessons[id];
    data.lessons[id] = { done: (prev?.done ?? 0) + 1, best: Math.max(prev?.best ?? 0, accuracy), at: today };
    save();
    return data.streak;
  },
  isDone: (id: string) => !!data.lessons[id]?.done,
  reset() { data = { v: 1, xp: 0, streak: 0, last: '', lessons: {}, gaps: {}, mis: {} }; save(); },
};
