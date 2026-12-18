/**
 * npm run validate: checks lesson data against the curriculum and the
 * "Lesson definition of done" rules that can be checked mechanically.
 */
import { curriculum } from '../src/curriculum';
import { lessons } from '../src/lessons';
import type { Lesson } from '../src/types';
import { runChain, type PluginDef } from '../src/playground/pluginChain';
import { pluginLessonTrace } from '../src/lessons/plugins';
import { runEavQuery } from '../src/playground/eavSql';
import { quizzes } from '../src/exercises/quizzes';
import { cheatSheet, glossary } from '../src/reference/glossary';

const errors: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

// Curriculum: ids are unique (chapters and lessons).
const seen = new Set<string>();
for (const ch of curriculum) {
  if (seen.has(ch.id)) fail('curriculum', `duplicate chapter id "${ch.id}"`);
  seen.add(ch.id);
}
const curriculumIds = new Set<string>();
for (const l of curriculum.flatMap((c) => c.lessons)) {
  if (curriculumIds.has(l.id)) fail('curriculum', `duplicate lesson id "${l.id}"`);
  curriculumIds.add(l.id);
}

const checkLesson = (key: string, lesson: Lesson) => {
  const at = `lesson "${key}"`;
  if (lesson.id !== key) fail(at, `registry key does not match lesson.id "${lesson.id}"`);
  if (!curriculumIds.has(lesson.id)) fail(at, 'not listed in src/curriculum.ts');

  const n = lesson.steps.length;
  if (n < 6 || n > 9) fail(at, `has ${n} steps; expected 6 to 9`);
  if (lesson.learn.length < 4 || lesson.learn.length > 6)
    fail(at, `learn list has ${lesson.learn.length} items; expected 4 to 6`);

  // Every learn index exists, and every learn item is attached to exactly one step.
  const attached = new Map<number, number>();
  lesson.steps.forEach((s, i) => {
    if (s.learn === undefined) return;
    if (!Number.isInteger(s.learn) || s.learn < 0 || s.learn >= lesson.learn.length)
      fail(`${at} step ${i + 1}`, `learn index ${s.learn} does not exist`);
    else if (attached.has(s.learn))
      fail(`${at} step ${i + 1}`, `learn index ${s.learn} already attached to step ${attached.get(s.learn)! + 1}`);
    else attached.set(s.learn, i);
  });
  lesson.learn.forEach((item, i) => {
    if (!attached.has(i)) fail(at, `learn item ${i} ("${item}") is not attached to any step`);
  });

  // Every scene node id referenced by a step exists.
  const nodeIds = new Set(lesson.nodeIds);
  if (nodeIds.size !== lesson.nodeIds.length) fail(at, 'nodeIds contains duplicates');
  const titles = new Set<string>();
  lesson.steps.forEach((s, i) => {
    const where = `${at} step ${i + 1}`;
    for (const ref of lesson.refs(s.scene)) {
      if (!nodeIds.has(ref)) fail(where, `scene refers to unknown node id "${ref}"`);
    }
    if (titles.has(s.title)) fail(where, `duplicate step title "${s.title}"`);
    titles.add(s.title);
    if (s.body.length === 0 || s.body.length > 2) fail(where, `has ${s.body.length} paragraphs; expected 1 or 2`);
    if (s.code) {
      const lines = s.code.snippet.split('\n').length;
      for (const f of s.code.focus ?? []) {
        if (f < 1 || f > lines) fail(where, `code focus line ${f} is outside the ${lines}-line snippet`);
      }
    }
  });
};

for (const [key, lesson] of Object.entries(lessons)) checkLesson(key, lesson);

// Plugin-chain engine: cases worked out by hand from PluginListGenerator::inheritPlugins and
// Interceptor::___callPlugins (Magento 2.4.7). The first one is the plugins lesson's example.
const add = (n: number) => ({ kind: 'add' as const, n });
const none = { kind: 'none' as const, n: 0 };
const chainCases: { name: string; plugins: PluginDef[]; input: number; order: string[]; result: number }[] = [
  {
    name: 'lesson example',
    plugins: [
      { name: 'Discount', sortOrder: 10, before: add(-10) },
      { name: 'Logger', sortOrder: 20, around: { proceed: true, op: none } },
      { name: 'Fee', sortOrder: 30, after: add(5) },
    ],
    input: 100,
    order: ['before:Discount', 'around-enter:Logger', 'original', 'after:Fee', 'around-exit:Logger'],
    result: 113,
  },
  {
    name: 'missing sortOrder runs first',
    plugins: [
      { name: 'A', sortOrder: 10, after: add(1) },
      { name: 'B', after: add(2) },
    ],
    input: 10,
    order: ['original', 'after:B', 'after:A'],
    result: 15,
  },
  {
    name: 'around nests later plugins; its own after stays outside',
    plugins: [
      { name: 'W', sortOrder: 10, around: { proceed: true, op: none }, after: add(1) },
      { name: 'I', sortOrder: 20, before: add(0), after: add(2) },
    ],
    input: 10,
    order: ['around-enter:W', 'before:I', 'original', 'after:I', 'around-exit:W', 'after:W'],
    result: 15,
  },
  {
    name: 'around without $proceed skips nested plugins',
    plugins: [
      { name: 'C', sortOrder: 10, around: { proceed: false, op: { kind: 'set', n: 7 } } },
      { name: 'D', sortOrder: 20, after: add(100) },
    ],
    input: 10,
    order: ['around-enter:C', 'around-exit:C'],
    result: 7,
  },
  {
    name: 'disabled plugin is skipped',
    plugins: [{ name: 'X', sortOrder: 1, disabled: true, after: add(1) }],
    input: 10,
    order: ['original'],
    result: 12,
  },
];
for (const c of chainCases) {
  const { trace, result } = runChain(c.plugins, c.input, (x) => Math.round(x * 1.2 * 100) / 100);
  const order = trace.map((t) => (t.plugin ? `${t.kind}:${t.plugin}` : t.kind));
  if (JSON.stringify(order) !== JSON.stringify(c.order) || result !== c.result)
    fail(`plugin chain "${c.name}"`, `got ${order.join(' → ')} = ${result}`);
}
const lessonLast = pluginLessonTrace[pluginLessonTrace.length - 1].cells[2];
if (Number(lessonLast) !== chainCases[0].result || pluginLessonTrace.length !== chainCases[0].order.length)
  fail('lesson "plugins"', 'trace table does not match the plugin-chain engine');

// EAV model: cases worked out by hand from the Eav and Catalog collection classes (Magento 2.4.7).
const eavCases: {
  name: string;
  q: Parameters<typeof runEavQuery>[0];
  ids: number[];
  joins: number;
  unions: number;
  check?: (r: ReturnType<typeof runEavQuery>) => boolean;
}[] = [
  {
    name: 'select name+status, store 0: two SELECTs glued by UNION ALL',
    q: { select: ['name', 'status'], filters: [], storeId: 0, pageSize: 20 },
    ids: [1, 2, 3, 4],
    joins: 0,
    unions: 2,
    check: (r) => r.valuesSql!.split('UNION ALL').length === 2 && r.items[0].name === 'Basic Tee' && r.items[1].status === '1',
  },
  {
    name: 'store view 1 falls back to store 0 per value',
    q: { select: ['name', 'status'], filters: [], storeId: 1, pageSize: 20 },
    ids: [1, 2, 3, 4],
    joins: 0,
    unions: 2,
    check: (r) =>
      r.items[0].name === 'Basic T-Shirt' && r.items[1].name === 'Striped Tee' && r.items[1].status === '2' &&
      r.valuesSql!.includes('(t_d.store_id = IFNULL(t_s.store_id, 0))'),
  },
  {
    name: 'status filter in store view 1: default + store join, store override wins',
    q: { select: [], filters: [{ code: 'status', value: '1' }], storeId: 1, pageSize: 20 },
    ids: [1, 3, 4],
    joins: 2,
    unions: 0,
    check: (r) =>
      r.mainSql ===
      [
        'SELECT e.*,',
        '       IF(at_status.value_id > 0, at_status.value, at_status_default.value) AS status',
        'FROM catalog_product_entity AS e',
        'INNER JOIN catalog_product_entity_int AS at_status_default',
        "  ON (at_status_default.entity_id = e.entity_id) AND (at_status_default.attribute_id = '97') AND at_status_default.store_id = 0",
        'LEFT JOIN catalog_product_entity_int AS at_status',
        "  ON (at_status.entity_id = e.entity_id) AND (at_status.attribute_id = '97') AND (at_status.store_id = 1)",
        "WHERE (IF(at_status.value_id > 0, at_status.value, at_status_default.value) = '1')",
        'LIMIT 20',
      ].join('\n'),
  },
  {
    name: 'status filter in store 0: one join',
    q: { select: [], filters: [{ code: 'status', value: '1' }], storeId: 0, pageSize: 20 },
    ids: [1, 2, 3, 4],
    joins: 1,
    unions: 0,
  },
  {
    name: 'static filter is a WHERE on e',
    q: { select: ['name'], filters: [{ code: 'sku', value: 'TEE-1' }], storeId: 0, pageSize: 20 },
    ids: [1],
    joins: 0,
    unions: 1,
    check: (r) => r.mainSql.includes("WHERE (e.sku = 'TEE-1')"),
  },
  {
    name: 'a filtered attribute is not loaded again',
    q: { select: ['name'], filters: [{ code: 'name', value: 'Tote' }], storeId: 1, pageSize: 20 },
    ids: [3],
    joins: 2,
    unions: 0,
    check: (r) => r.valuesSql === null && r.items[0].name === 'Tote',
  },
  {
    name: 'inner join drops products without a value; LIMIT applies',
    q: { select: ['description'], filters: [{ code: 'visibility', value: '4' }], storeId: 0, pageSize: 2 },
    ids: [1, 2],
    joins: 1,
    unions: 1,
  },
];
for (const c of eavCases) {
  const r = runEavQuery(c.q);
  const ok =
    JSON.stringify(r.entityIds) === JSON.stringify(c.ids) && r.joins === c.joins && r.unions === c.unions && (c.check?.(r) ?? true);
  if (!ok) fail(`eav model "${c.name}"`, `got ids ${r.entityIds.join(',')}, joins ${r.joins}, unions ${r.unions}`);
}


// Exercises: every playable lesson has 3 to 5 questions; options, answers and steps are valid.
for (const id of Object.keys(lessons)) if (!quizzes[id]) fail(`quiz "${id}"`, 'lesson has no quiz');
for (const [id, qs] of Object.entries(quizzes)) {
  const at = `quiz "${id}"`;
  const lesson = lessons[id];
  if (!lesson) {
    fail(at, 'no registered lesson with this id');
    continue;
  }
  if (qs.length < 3 || qs.length > 5) fail(at, `has ${qs.length} questions; expected 3 to 5`);
  qs.forEach((q, i) => {
    const w = `${at} question ${i + 1}`;
    if (q.options.length < 2 || q.options.length > 4) fail(w, `has ${q.options.length} options; expected 2 to 4`);
    if (new Set(q.options).size !== q.options.length) fail(w, 'duplicate options');
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) fail(w, `answer ${q.answer} out of range`);
    if (!Number.isInteger(q.step) || q.step < 1 || q.step > lesson.steps.length) fail(w, `step ${q.step} does not exist`);
    if (!q.why.trim()) fail(w, 'missing explanation');
  });
}

// Reference: glossary slugs and matches are unique, lessons and steps exist, and every
// match string appears in lesson text as `code` or **bold** (so it actually links).
const spans = new Set<string>();
for (const l of Object.values(lessons))
  for (const s of l.steps)
    for (const p of s.body)
      for (const m of p.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*/g)) spans.add((m[1] ?? m[2]).toLowerCase());
const slugs = new Set<string>();
const matches = new Map<string, string>();
for (const t of glossary) {
  const at = `glossary "${t.slug}"`;
  if (slugs.has(t.slug)) fail(at, 'duplicate slug');
  slugs.add(t.slug);
  const lesson = lessons[t.lesson];
  if (!lesson) fail(at, `unknown lesson "${t.lesson}"`);
  else if (t.step < 1 || t.step > lesson.steps.length) fail(at, `step ${t.step} does not exist`);
  for (const m of t.match) {
    const k = m.toLowerCase();
    if (matches.has(k)) fail(at, `match "${m}" already used by "${matches.get(k)}"`);
    matches.set(k, t.slug);
    if (!spans.has(k)) fail(at, `match "${m}" never appears as code or bold in a lesson`);
  }
}
for (const g of cheatSheet)
  for (const r of g.rows) if (!lessons[r.lesson]) fail(`cheat sheet "${r.name}"`, `unknown lesson "${r.lesson}"`);

if (errors.length) {
  console.error(`validate: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(
  `validate: OK (${Object.keys(lessons).length} lesson(s), ${curriculumIds.size} curriculum entries)`,
);
