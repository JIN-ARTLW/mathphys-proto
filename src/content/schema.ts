/**
 * Content schema: the single source of truth for what a lesson / bridge / course file may contain.
 * Used only at build time (scripts/build-content.ts) to validate YAML and normalise it into
 * src/generated/content.json. The app imports the inferred *types* only, so zod is not bundled.
 *
 * Text fields ("rich") are Korean text with inline math $...$, display math $$...$$ and <b>bold</b>.
 * TeX fields are raw TeX without dollar signs.
 */
import { z } from 'zod';

const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/i, 'id는 영문/숫자/하이픈만 쓸 수 있어요');
const Rich = z.string().min(1);
const Tex = z.string().min(1);

/* ---------- visualisations (src/viz/*) ---------- */
const VizBase = {
  height: z.number().default(150),
  minHeight: z.number().optional(),
  /** what happens to the viz when the learner presses 확인 */
  onAnswer: z.enum(['restart', 'reveal', 'blockForce']).optional(),
};
const SpringRow = z.strictObject({
  m: z.number().default(1),
  label: z.string().optional(),
  count: z.boolean().default(false),
  color: z.enum(['purple', 'orange']).default('purple'),
});
export const VizSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('spring'), ...VizBase,
    x0: z.number().default(1),
    force: z.boolean().default(false),
    drag: z.boolean().default(false),
    energy: z.boolean().default(false),
    autostart: z.boolean().default(false),
    rows: z.array(SpringRow).default([{ m: 1, count: false, color: 'purple' }]),
    /** restart the motion whenever a slider changes */
    restartOnChange: z.boolean().default(false),
    /** text under the sliders: 'period' → "한 번 왕복하는 데 N초" */
    readout: z.enum(['period']).optional(),
    okMessage: z.string().optional(),
  }),
  z.strictObject({
    type: z.literal('graph'), ...VizBase,
    fn: z.enum(['cos', 'sin', 'negsin']),
    label: z.string().default('x'),
    color: z.enum(['blue', 'green']).default('blue'),
    rail: z.boolean().default(false),
    t0: z.number().default(1),
    dt: z.number().default(1.5),
    /** hide secant/tangent until the answer is checked (use with onAnswer: reveal) */
    hide: z.boolean().default(false),
  }),
  z.strictObject({ type: z.literal('wave'), ...VizBase, mode: z.enum(['slope', 'period']), w: z.number().default(1) }),
  z.strictObject({ type: z.literal('workArea'), ...VizBase, x: z.number().default(1) }),
  z.strictObject({ type: z.literal('circle'), ...VizBase, a: z.number().default(1.05), arc: z.boolean().default(false) }),
]);

export const ControlSchema = z.strictObject({
  param: z.string(),
  label: z.string().default(''),
  tex: Tex,
  min: z.number(), max: z.number(), step: z.number(), value: z.number(),
  aria: z.string().optional(),
});

/* ---------- shared pieces ---------- */
const StepObj = z.strictObject({
  text: Rich,
  /** bridge ids offered as "모르겠어요?" on this step */
  bridges: z.array(Id).default([]),
  /** viz action to run when this step appears */
  do: z.enum(['shrinkDt']).optional(),
});
export const StepSchema = z.union([z.string().min(1).transform(text => ({ text, bridges: [] as string[], do: undefined as 'shrinkDt' | undefined })), StepObj]);

const Gloss = z.array(z.tuple([Tex, z.string()]));

export const BlockSchema = z.strictObject({
  id: Id,
  /** math block */
  tex: Tex.optional(),
  /** word block */
  text: z.string().optional(),
  /** card block (order questions): small label above the formula */
  label: z.string().optional(),
  /** misconception name recorded when this block makes the answer wrong */
  mis: z.string().optional(),
  /** feedback shown when this block makes the answer wrong */
  fb: Rich.optional(),
  /** spring viz with onAnswer: blockForce — which force law this block stands for */
  force: z.enum(['restore', 'push', 'square', 'damp']).optional(),
  /** spring viz message when this block's force misbehaves */
  msg: z.string().optional(),
}).refine(b => b.tex || b.text, { message: '블록에는 tex 또는 text가 있어야 해요' });

/** template for slot questions: 'slot' | 'frac' (two slots) | 'sqrtfrac' (two slots) | {tex} | {text} */
export const TemplateItem = z.union([
  z.enum(['slot', 'frac', 'sqrtfrac']),
  z.strictObject({ tex: Tex }),
  z.strictObject({ text: z.string() }),
]);

export const RuleSchema = z.strictObject({
  /** exact selection, in slot order */
  is: z.array(Id).optional(),
  /** selection contains this block */
  has: Id.optional(),
  /** first slot is not this block */
  firstNot: Id.optional(),
  mis: z.string(),
  fb: Rich,
}).refine(r => r.is || r.has || r.firstNot, { message: 'rule에는 is / has / firstNot 중 하나가 필요해요' });

const Judged = {
  blocks: z.array(BlockSchema).min(1),
  /** every accepted selection, in slot order */
  answers: z.array(z.array(Id)).min(1),
  /** the correct answer, shown on the wrong-answer sheet (rich) */
  answer: Rich,
  /** checked in order before falling back to the block's own mis/fb */
  rules: z.array(RuleSchema).default([]),
  /** used when nothing else explains the mistake */
  otherwise: z.strictObject({ mis: z.string().optional(), fb: Rich }).optional(),
  hints: z.array(Rich).default([]),
  explain: Rich,
  /** bridge ids offered on the wrong-answer sheet */
  bridges: z.array(Id).default([]),
};

const CardBase = { id: Id, tag: z.string(), prompt: Rich };

export const CardSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('concept'), ...CardBase,
    viz: VizSchema.optional(),
    controls: z.array(ControlSchema).default([]),
    gloss: Gloss.default([]),
    steps: z.array(StepSchema).min(1),
  }),
  z.strictObject({
    type: z.literal('slots'), ...CardBase, ...Judged,
    viz: VizSchema.optional(),
    gloss: Gloss.default([]),
    template: z.array(TemplateItem).min(1),
  }),
  z.strictObject({
    type: z.literal('order'), ...CardBase, ...Judged,
    boss: z.boolean().default(false),
  }),
  z.strictObject({
    type: z.literal('fix'), ...CardBase,
    lines: z.array(Tex).min(2),
    /** 1-based number of the wrong line */
    wrongLine: z.number().int().min(1),
    /** feedback when a correct line is picked */
    wrongPick: z.strictObject({ fb: Rich, answer: Rich, mis: z.string().default('유도 검증') }),
    hints: z.array(Rich).default([]),
    bridges: z.array(Id).default([]),
    /** phase 2: rewrite the wrong line with blocks */
    repair: z.strictObject({
      prompt: Rich,
      template: z.array(TemplateItem).min(1),
      ...Judged,
    }),
  }),
]);

export const LessonSchema = z.strictObject({
  id: Id,
  title: z.string(),
  minutes: z.number().optional(),
  intro: z.string().optional(),
  cards: z.array(CardSchema).min(1),
});

export const BridgeSchema = z.strictObject({
  id: Id,
  title: z.string(),
  /** short name for the result screen / gap map */
  short: z.string(),
  viz: VizSchema.optional(),
  controls: z.array(ControlSchema).default([]),
  pages: z.array(StepSchema).min(1),
  check: z.strictObject({
    question: Rich,
    options: z.array(z.strictObject({ text: Rich, correct: z.boolean().default(false), feedback: Rich.optional() })).min(2),
    explain: Rich,
  }),
});

export const CourseSchema = z.strictObject({
  id: Id,
  title: z.string(),
  units: z.array(z.strictObject({
    id: Id,
    title: z.string(),
    tag: z.string(),
    /** optional English name; some skins print it as a subtitle */
    en: z.string().optional(),
    /** album sleeve colour on the home screen (#rrggbb); default is the brand colour */
    color: z.string().regex(/^#[0-9a-f]{6}$/i, '색은 #rrggbb 형식이에요').optional(),
    lessons: z.array(z.strictObject({ id: Id, title: z.string(), short: z.string().optional() })).min(1),
  })).min(1),
});

export type Viz = z.infer<typeof VizSchema>;
export type Control = z.infer<typeof ControlSchema>;
export type Step = z.infer<typeof StepSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type Template = z.infer<typeof TemplateItem>[];
export type Rule = z.infer<typeof RuleSchema>;
export type Card = z.infer<typeof CardSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
export type Bridge = z.infer<typeof BridgeSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type JudgedPart = Pick<Extract<Card, { type: 'slots' }>, 'blocks' | 'answers' | 'answer' | 'rules' | 'otherwise' | 'hints' | 'explain' | 'bridges'>;

export interface ContentBundle {
  courses: Course[];
  lessons: Record<string, Lesson>;
  bridges: Record<string, Bridge>;
}
