/**
 * npm run validate: checks lesson data against the curriculum and the
 * "Lesson definition of done" rules that can be checked mechanically.
 */
import { curriculum } from '../src/curriculum';
import { lessons } from '../src/lessons';
import type { Lesson } from '../src/types';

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

if (errors.length) {
  console.error(`validate: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(
  `validate: OK (${Object.keys(lessons).length} lesson(s), ${curriculumIds.size} curriculum entries)`,
);
