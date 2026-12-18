/**
 * npm run validate: checks lesson data against the curriculum and the
 * "Lesson definition of done" rules that can be checked mechanically.
 */
import { curriculum } from '../src/curriculum';
import { lessons } from '../src/lessons';
import type { Lesson } from '../src/types';
import { runChain, type PluginDef } from '../src/playground/pluginChain';
import { pluginLessonTrace } from '../src/lessons/plugins';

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

if (errors.length) {
  console.error(`validate: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(
  `validate: OK (${Object.keys(lessons).length} lesson(s), ${curriculumIds.size} curriculum entries)`,
);
