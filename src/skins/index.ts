/**
 * Skin registry. Pick with ?skin=<id> (remembered). To add a skin: make src/skins/<id>/
 * with <id>.css (tokens under :root[data-skin=<id>] + scoped decoration) and an index.ts, then list it here.
 */
import type { Skin } from './types';
import { storage } from '../core/storage';
import { lp } from './lp';
import { collage } from './collage';

const SKINS: Record<string, Skin> = { collage, lp };
export const DEFAULT_SKIN = 'collage';
let current: Skin = SKINS[DEFAULT_SKIN];

export function useSkin(id?: string | null) {
  const pick = (id && SKINS[id]) ? id : storage.get('skin', DEFAULT_SKIN);
  current = SKINS[pick] ?? SKINS[DEFAULT_SKIN];
  document.documentElement.dataset.skin = current.id;
  storage.set('skin', current.id);
}
export const skin = () => current;
export const skins = () => Object.values(SKINS);
export type { Skin } from './types';
