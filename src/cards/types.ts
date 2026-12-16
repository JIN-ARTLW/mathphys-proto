import type { Block } from '../content/schema';
import type { Verdict } from '../content/judge';

/** What pressing the main button on a card led to. The lesson screen turns this into effects. */
export type Outcome =
  | { kind: 'step' }                                   // concept: showed the next step
  | { kind: 'understood' }                             // concept: read to the end
  | { kind: 'nudge'; msg: string }                     // not ready (empty slots, nothing picked)
  | { kind: 'found' }                                  // fix: found the wrong line → phase 2
  | { kind: 'verdict'; verdict: Verdict; explain: string; answer: string; bridges: string[]; chosen: Block[] };

/** A mounted card. Each card type (src/cards/*.ts) builds one; register it in src/cards/index.ts. */
export interface CardView {
  prompt: string;
  hints: string[];
  face?: string;
  /** main button label + colour at the start */
  primary: [string, '' | 'pur'];
  /** HTML below the prompt */
  body: string;
  /** after the HTML is in the page */
  mount(main: HTMLElement): void;
  submit(): Outcome;
  /** after a verdict: colour the answer and let the figure react */
  showResult?(ok: boolean, chosen: Block[]): void;
  /** number keys 1–9 */
  key?(n: number): void;
  stop(): void;
}
export interface CardEnv { phase: number; firstBlocks: boolean; boss?: boolean }
