/**
 * Viz registry. To add a new kind of figure:
 *   1. add its params to VizSchema in src/content/schema.ts
 *   2. write a VizFactory (see spring.ts) and register it below
 *   3. list its slider params in VIZ_PARAMS (scripts/build-content.ts)
 */
import type { Viz } from '../content/schema';
import type { VizFactory, VizInstance } from './types';
import { spring } from './spring';
import { graph } from './graph';
import { wave, workArea, circle } from './plots';

const REGISTRY: { [K in Viz['type']]: VizFactory<Extract<Viz, { type: K }>> } = { spring, graph, wave, workArea, circle };

export function createViz(cv: HTMLCanvasElement, spec: Viz): VizInstance {
  return (REGISTRY[spec.type] as VizFactory)(cv, spec);
}
/** <canvas> markup sized by the spec; the canvas shrinks first when the screen is short */
export const vizCanvas = (spec: Viz, id = 'cv') =>
  `<canvas class="sim" id="${id}" style="--h:${spec.height}px${spec.minHeight ? `;--mn:${spec.minHeight}px` : ''}"></canvas>`;
export type { VizInstance } from './types';
