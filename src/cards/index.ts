/**
 * Card registry. To add a new question type:
 *   1. add its fields to CardSchema in src/content/schema.ts (and checks in scripts/build-content.ts)
 *   2. write a function (card, env) => CardView in this folder
 *   3. register it below — the lesson screen needs no change
 */
import type { Card } from '../content/schema';
import type { CardView, CardEnv } from './types';
import { conceptCard } from './concept';
import { slotsCard, orderCard } from './slots';
import { fixCard } from './fix';

const REGISTRY: { [K in Card['type']]: (c: Extract<Card, { type: K }>, env: CardEnv) => CardView } = {
  concept: conceptCard, slots: slotsCard, order: orderCard, fix: fixCard,
};
export const createCard = (c: Card, env: CardEnv): CardView => (REGISTRY[c.type] as (c: Card, e: CardEnv) => CardView)(c, env);
export type { CardView, Outcome } from './types';
