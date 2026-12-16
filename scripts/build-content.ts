/**
 * content/*.yaml  →  validate  →  src/generated/content.json
 *
 *   npm run content      (also runs automatically inside `npm run dev` and `npm run build`)
 *
 * Checks, with Korean messages pointing at file + card:
 *   - YAML syntax (with line numbers)
 *   - schema (src/content/schema.ts): required fields, allowed values
 *   - cross references: bridge ids, block ids in answers/rules, slot counts, viz/control params
 *   - every TeX formula actually compiles with KaTeX, and $ signs are balanced
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load, YAMLException } from 'js-yaml';
import katex from 'katex';
import { z, type ZodType } from 'zod';
import {
  CourseSchema, LessonSchema, CardSchema, BridgeSchema,
  type Course, type Lesson, type Bridge, type Card, type Template, type Viz, type ContentBundle,
} from '../src/content/schema.ts';

z.config(z.locales.ko());

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const OUT = path.join(ROOT, 'src/generated/content.json');

export interface BuildResult { ok: boolean; errors: string[]; warnings: string[]; summary: string; bundle?: ContentBundle }

const VIZ_PARAMS: Record<Viz['type'], string[]> = {
  spring: ['k', 'm'], graph: ['dt', 't0'], wave: ['w'], workArea: ['x'], circle: ['a'],
};

export function slotCount(t: Template): number {
  return t.reduce((n, it) => n + (it === 'slot' ? 1 : it === 'frac' || it === 'sqrtfrac' ? 2 : 0), 0);
}

/** all inline/display TeX inside a rich string, plus stray-$ detection */
function texInRich(s: string): { tex: string[]; stray: boolean } {
  const tex: string[] = [];
  const rest = s.replace(/\$\$([^$]+)\$\$/g, (_, t) => { tex.push(t); return ''; })
    .replace(/\$([^$]+)\$/g, (_, t) => { tex.push(t); return ''; });
  return { tex, stray: rest.includes('$') };
}

export function buildContent(opts: { write?: boolean } = {}): BuildResult {
  const errors: string[] = [], warnings: string[] = [];
  const err = (where: string, msg: string) => errors.push(`✗ ${where}: ${msg}`);
  const warn = (where: string, msg: string) => warnings.push(`! ${where}: ${msg}`);

  const loadYaml = (file: string): unknown => {
    const rel = path.relative(ROOT, file);
    try { return load(fs.readFileSync(file, 'utf8')) ?? {}; }
    catch (e) {
      if (e instanceof YAMLException) err(`${rel}:${(e.mark?.line ?? 0) + 1}`, `YAML 문법 오류 — ${e.reason}`);
      else err(rel, String(e));
      return undefined;
    }
  };
  const parse = <T>(rel: string, raw: unknown, schema: ZodType<T>, prefix = ''): T | null => {
    const r = schema.safeParse(raw);
    if (r.success) return r.data;
    for (const iss of r.error.issues) {
      // turn ['blocks', 1, 'fb'] into "blocks[1](id) › fb"
      let cur: any = raw, label = prefix;
      for (const k of iss.path) {
        cur = cur?.[k as any];
        label += typeof k === 'number' ? `[${k}]${cur?.id ? `(${cur.id})` : ''}` : (label ? ' › ' : '') + String(k);
      }
      err(rel, `${label || '(파일 전체)'} — ${iss.message}`);
    }
    return null;
  };
  const readYaml = <T>(file: string, schema: ZodType<T>): T | null => {
    const raw = loadYaml(file);
    return raw === undefined ? null : parse(path.relative(ROOT, file), raw, schema);
  };
  /** lessons are checked card by card, so one broken card does not hide the others' problems */
  const readLesson = (file: string): Lesson | null => {
    const raw = loadYaml(file); if (raw === undefined) return null;
    const rel = path.relative(ROOT, file);
    const head = parse(rel, raw, LessonSchema.extend({ cards: z.array(z.unknown()).min(1) }));
    if (!head) return null;
    const cards = head.cards.map((c: any, i) => parse(rel, c, CardSchema, `cards[${i}]${c?.id ? `(${c.id})` : ''}`));
    return { ...head, cards: cards.filter(Boolean) as Card[] };
  };
  const files = (dir: string) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.ya?ml$/.test(f)).sort().map(f => path.join(dir, f)) : [];
  const idMatchesFile = (file: string, id: string) => {
    if (path.basename(file).replace(/\.ya?ml$/, '') !== id) err(path.relative(ROOT, file), `파일 이름과 id(${id})가 같아야 해요`);
  };

  /* ---------- load ---------- */
  const courses: Course[] = [];
  for (const f of fs.readdirSync(CONTENT).filter(f => /^course-.*\.ya?ml$/.test(f)).map(f => path.join(CONTENT, f))) {
    const c = readYaml(f, CourseSchema); if (c) courses.push(c);
  }
  const lessons: Record<string, Lesson> = {}, lessonFile: Record<string, string> = {};
  for (const f of files(path.join(CONTENT, 'lessons'))) {
    const l = readLesson(f); if (!l) continue;
    idMatchesFile(f, l.id);
    if (lessons[l.id]) err(path.relative(ROOT, f), `레슨 id ${l.id}가 중복돼요`);
    lessons[l.id] = l; lessonFile[l.id] = path.relative(ROOT, f);
  }
  const bridges: Record<string, Bridge> = {}, bridgeFile: Record<string, string> = {};
  for (const f of files(path.join(CONTENT, 'bridges'))) {
    const b = readYaml(f, BridgeSchema); if (!b) continue;
    idMatchesFile(f, b.id);
    bridges[b.id] = b; bridgeFile[b.id] = path.relative(ROOT, f);
  }

  /* ---------- cross checks ---------- */
  const texJobs: { where: string; tex: string }[] = [];
  const rich = (where: string, s: string | undefined) => {
    if (!s) return;
    const r = texInRich(s);
    if (r.stray) err(where, `$ 기호 짝이 안 맞아요: "${s.slice(0, 40)}…"`);
    r.tex.forEach(tex => texJobs.push({ where, tex }));
  };
  const tex = (where: string, t: string) => texJobs.push({ where, tex: t });
  const bridgeRef = (where: string, ids: string[] = []) =>
    ids.forEach(id => { if (!bridges[id]) err(where, `기초 다리 "${id}"가 없어요 (content/bridges/${id}.yaml)`); });
  const vizCheck = (where: string, viz: Viz | undefined, controls: { param: string; tex: string; label: string }[] = []) => {
    controls.forEach(c => {
      tex(where + ' › controls', c.tex);
      if (!viz) err(where, `슬라이더(${c.param})가 있는데 viz가 없어요`);
      else if (!VIZ_PARAMS[viz.type].includes(c.param)) err(where, `${viz.type} 그림에는 "${c.param}" 슬라이더를 쓸 수 없어요 (가능: ${VIZ_PARAMS[viz.type].join(', ')})`);
    });
  };
  const judged = (where: string, j: any, slots: number | null) => {
    const ids = new Set<string>();
    j.blocks.forEach((b: any) => {
      if (ids.has(b.id)) err(where, `블록 id "${b.id}"가 중복돼요`); ids.add(b.id);
      if (b.tex) tex(`${where} › 블록 ${b.id}`, b.tex);
      rich(`${where} › 블록 ${b.id}`, b.fb);
      if (b.mis && !b.fb) warn(where, `블록 ${b.id}에 mis는 있는데 fb(설명)가 없어요`);
    });
    j.answers.forEach((a: string[], i: number) => {
      a.forEach(id => { if (!ids.has(id)) err(where, `answers[${i}]의 "${id}"는 없는 블록이에요`); });
      if (slots != null && a.length !== slots) err(where, `answers[${i}]는 ${a.length}개인데 빈칸은 ${slots}개예요`);
      if (slots == null && a.length !== j.answers[0].length) err(where, `answers끼리 길이가 달라요`);
    });
    j.rules.forEach((r: any, i: number) => {
      [...(r.is ?? []), r.has, r.firstNot].filter(Boolean).forEach((id: string) => {
        if (!ids.has(id)) err(where, `rules[${i}]의 "${id}"는 없는 블록이에요`);
      });
      rich(`${where} › rules[${i}]`, r.fb);
    });
    rich(where + ' › otherwise', j.otherwise?.fb);
    rich(where + ' › answer', j.answer);
    rich(where + ' › explain', j.explain);
    j.hints.forEach((h: string, i: number) => rich(`${where} › hints[${i}]`, h));
    bridgeRef(where, j.bridges);
  };
  const templateTex = (where: string, t: Template) => t.forEach(it => { if (typeof it === 'object' && 'tex' in it) tex(where + ' › template', it.tex); });

  for (const l of Object.values(lessons)) {
    const seen = new Set<string>();
    l.cards.forEach((c: Card) => {
      const where = `${lessonFile[l.id]} › ${c.id}`;
      if (seen.has(c.id)) err(where, '카드 id가 중복돼요'); seen.add(c.id);
      rich(where + ' › prompt', c.prompt);
      if (c.type === 'concept') {
        c.steps.forEach((s, i) => { rich(`${where} › steps[${i}]`, s.text); bridgeRef(`${where} › steps[${i}]`, s.bridges);
          if (s.do === 'shrinkDt' && c.viz?.type !== 'graph') err(where, 'do: shrinkDt는 graph 그림에서만 쓸 수 있어요'); });
        vizCheck(where, c.viz, c.controls);
        c.gloss.forEach(g => tex(where + ' › gloss', g[0]));
      }
      if (c.type === 'slots') {
        judged(where, c, slotCount(c.template)); templateTex(where, c.template);
        vizCheck(where, c.viz); c.gloss.forEach(g => tex(where + ' › gloss', g[0]));
        if (c.viz?.onAnswer === 'blockForce' && (c.viz.type !== 'spring' || c.blocks.some(b => !b.force)))
          err(where, 'onAnswer: blockForce는 spring 그림 + 모든 블록에 force가 있어야 해요');
        if (c.viz?.onAnswer === 'reveal' && !(c.viz.type === 'graph' && c.viz.hide)) warn(where, 'onAnswer: reveal은 graph + hide: true와 함께 써요');
      }
      if (c.type === 'order') judged(where, c, null);
      if (c.type === 'fix') {
        if (c.wrongLine > c.lines.length) err(where, `wrongLine(${c.wrongLine})이 줄 수(${c.lines.length})보다 커요`);
        c.lines.forEach((t, i) => tex(`${where} › lines[${i}]`, t));
        rich(where + ' › wrongPick', c.wrongPick.fb); rich(where + ' › wrongPick', c.wrongPick.answer);
        c.hints.forEach((h, i) => rich(`${where} › hints[${i}]`, h)); bridgeRef(where, c.bridges);
        rich(where + ' › repair.prompt', c.repair.prompt);
        judged(where + ' › repair', c.repair, slotCount(c.repair.template)); templateTex(where + ' › repair', c.repair.template);
      }
    });
    if (!courses.some(co => co.units.some(u => u.lessons.some(x => x.id === l.id))))
      warn(lessonFile[l.id], '어느 과정(course-*.yaml)에도 들어 있지 않아서 앱에 안 보여요');
  }
  for (const b of Object.values(bridges)) {
    const where = bridgeFile[b.id];
    b.pages.forEach((p, i) => { rich(`${where} › pages[${i}]`, p.text); bridgeRef(`${where} › pages[${i}]`, p.bridges);
      if (p.bridges.includes(b.id)) err(where, '자기 자신을 기초 다리로 걸 수 없어요'); });
    vizCheck(where, b.viz, b.controls);
    rich(where + ' › check', b.check.question); rich(where + ' › check', b.check.explain);
    b.check.options.forEach((o, i) => { rich(`${where} › options[${i}]`, o.text); rich(`${where} › options[${i}]`, o.feedback);
      if (!o.correct && !o.feedback) warn(where, `options[${i}] 오답에 feedback이 없어요`); });
    if (!b.check.options.some(o => o.correct)) err(where, '정답(correct: true) 보기가 하나도 없어요');
  }
  for (const co of courses) for (const u of co.units) for (const x of u.lessons)
    if (!lessons[x.id]) warn(`course-${co.id}.yaml`, `레슨 ${x.id}(${x.title}) 파일이 아직 없어요 → 앱에서 "준비 중"`);

  /* ---------- every formula must compile ---------- */
  for (const j of texJobs) {
    try { katex.renderToString(j.tex, { throwOnError: true, strict: 'ignore' }); }
    catch (e: any) { err(j.where, `수식 오류 "${j.tex}" — ${String(e.message || e).replace(/^KaTeX parse error: /, '')}`); }
  }

  const cardCount = Object.values(lessons).reduce((n, l) => n + l.cards.length, 0);
  const summary = `과정 ${courses.length}개 · 레슨 ${Object.keys(lessons).length}개 · 카드 ${cardCount}개 · 기초 다리 ${Object.keys(bridges).length}개 · 수식 ${texJobs.length}개`;
  const bundle: ContentBundle = { courses, lessons, bridges };
  if (!errors.length && opts.write !== false) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(bundle));
  }
  return { ok: !errors.length, errors, warnings, summary, bundle };
}

/* CLI */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = buildContent();
  r.warnings.forEach(w => console.warn(w));
  r.errors.forEach(e => console.error(e));
  console.log(r.ok ? `✓ 콘텐츠 검사 통과 — ${r.summary}` : `\n✗ 콘텐츠 오류 ${r.errors.length}개 — 위 내용을 고쳐 주세요`);
  process.exit(r.ok ? 0 : 1);
}
