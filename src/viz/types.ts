import type { Viz, Block } from '../content/schema';

/** A running figure on a <canvas>. Lessons talk to it only through this interface. */
export interface VizInstance {
  /** slider → figure (param names are listed per type in scripts/build-content.ts VIZ_PARAMS) */
  set(param: string, value: number): void;
  /** figure → slider, e.g. when an animation moves a parameter itself */
  onParam?: (param: string, value: number) => void;
  /** named step action from content (steps[].do) */
  action?(name: string): void;
  /** called after 확인 with the result and the chosen blocks */
  answer?(ok: boolean, chosen: Block[]): void;
  /** live text under the sliders (e.g. the period) */
  readout?(): string;
  stop(): void;
}
export type VizFactory<T extends Viz = Viz> = (cv: HTMLCanvasElement, spec: T) => VizInstance;

export interface Palette { ink: string; mut: string; sub: string; dk: boolean }
