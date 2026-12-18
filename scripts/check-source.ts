/**
 * MAGENTO_SRC=/path/to/magento2@2.4.7 npm run check:source
 *
 * Accuracy aid for reviews (not part of CI: it needs a checkout of the pinned tag).
 * Pulls every name a learner might copy out of the course (classes, Class::method,
 * file paths, module names, CLI commands, code identifiers) from lessons, code panels,
 * quizzes and the glossary, and checks each one exists in the Magento source.
 * A hit proves the name exists, not that the sentence around it is right: anything
 * reported still needs a human look, and a clean run is not a full review.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { lessons } from '../src/lessons';
import { quizzes } from '../src/exercises/quizzes';
import { cheatSheet, glossary } from '../src/reference/glossary';

const SRC = process.env.MAGENTO_SRC;
if (!SRC || !existsSync(join(SRC, 'app/code/Magento'))) {
  console.error('Set MAGENTO_SRC to a magento/magento2 checkout of the pinned tag.');
  process.exit(2);
}

/* ---------- corpus: every identifier and file in the source tree ---------- */
const EXT = /\.(php|xml|phtml|js|graphqls|xsd|html|json|less)$/;
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'Test' || name === 'tests') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (EXT.test(name)) files.push(p);
  }
};
for (const top of ['app', 'lib', 'setup', 'pub', 'bin']) if (existsSync(join(SRC, top))) walk(join(SRC, top));

const words = new Set<string>();
const colonWords = new Set<string>();
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) words.add(m[0]);
  for (const m of text.matchAll(/[a-z][a-z0-9_-]*(?::[a-z0-9_-]+)+/g)) colonWords.add(m[0]);
}

/* ---------- course text, with where each string came from ---------- */
type Text = { where: string; text: string; code: boolean };
const texts: Text[] = [];
for (const [id, l] of Object.entries(lessons)) {
  texts.push({ where: `${id} summary`, text: l.summary, code: false });
  l.learn.forEach((t, i) => texts.push({ where: `${id} learn ${i}`, text: t, code: false }));
  l.steps.forEach((s, i) => {
    const at = `${id} step ${i + 1}`;
    texts.push({ where: at, text: [s.title, ...s.body, s.stat?.label ?? ''].join('\n'), code: false });
    if (s.code) {
      texts.push({ where: `${at} code header`, text: s.code.file, code: false });
      texts.push({ where: `${at} code`, text: s.code.snippet, code: true });
    }
  });
}
for (const [id, qs] of Object.entries(quizzes))
  qs.forEach((q, i) => texts.push({ where: `${id} quiz ${i + 1}`, text: [q.q, ...q.options, q.why].join('\n'), code: false }));
for (const t of glossary) texts.push({ where: `glossary ${t.slug}`, text: `${t.term}\n${t.def}`, code: false });
for (const g of cheatSheet) for (const r of g.rows) texts.push({ where: `cheat ${r.name}`, text: `${r.name}\n${r.what}`, code: false });

/** Names a lesson labels as invented examples, and Hyvä (outside the Magento repo). */
const INVENTED = /\b(Vendor|Acme|MyModule|Hyva)\b/;

const problems = new Map<string, Set<string>>();
const report = (what: string, where: string) => {
  if (!problems.has(what)) problems.set(what, new Set());
  problems.get(what)!.add(where);
};

/* ---------- checks ---------- */
const moduleDir = (mod: string) => join(SRC, 'app/code/Magento', mod);
/** Path of a class file, for Magento\Framework\… and Magento\<Module>\…; null for generated types. */
function classFile(fqcn: string): string | null {
  const parts = fqcn.replace(/^\\/, '').split('\\');
  if (parts[0] !== 'Magento' || parts.length < 3) return null;
  const rel = parts[1] === 'Framework' ? join('lib/internal/Magento/Framework', ...parts.slice(2)) : join('app/code/Magento', ...parts.slice(1));
  return join(SRC!, rel + '.php');
}
const GENERATED = /(Factory|Proxy|Interceptor|ExtensionInterface|Extension|ExtensionAttributes)$/;

for (const { where, text, code } of texts) {
  // 1. Fully qualified class names, optionally ::method.
  for (const m of text.matchAll(/\\?Magento(?:\\[A-Za-z0-9_]+)+(?:::([a-zA-Z_][A-Za-z0-9_]*))?/g)) {
    const [full, method] = [m[0].split('::')[0], m[1]];
    if (INVENTED.test(full)) continue;
    const base = GENERATED.test(full) ? full.replace(GENERATED, '') : full;
    const file = classFile(base);
    // A namespace (not a class) names a directory.
    if (!file) continue;
    if (!existsSync(file) && !existsSync(file.replace(/\.php$/, ''))) {
      report(`class ${full}`, where);
      continue;
    }
    if (method && existsSync(file) && !new RegExp(`function\\s+&?${method}\\s*\\(`).test(readFileSync(file, 'utf8'))) {
      if (!words.has(method)) report(`method ${full}::${method}`, where);
      else report(`method ${full}::${method} (exists elsewhere, check the class)`, where);
    }
  }
  // 2. Short Class::method references.
  for (const m of text.matchAll(/\b([A-Z][A-Za-z0-9]+)::([a-z_][A-Za-z0-9_]*)\b/g)) {
    if (INVENTED.test(m[0]) || m[1] === 'class') continue;
    if (!words.has(m[1])) report(`class name ${m[1]}`, where);
    if (!words.has(m[2])) report(`method ${m[0]}`, where);
  }
  // 3. Module names.
  for (const m of text.matchAll(/\bMagento_([A-Za-z0-9]+)\b/g)) if (!existsSync(moduleDir(m[1]))) report(`module ${m[0]}`, where);
  // 4. Paths into the source tree.
  for (const m of text.matchAll(/\b(?:app\/code\/Magento|lib\/internal\/Magento|app\/etc|pub|setup\/src|vendor\/magento)\/[A-Za-z0-9_./-]+[A-Za-z0-9_]/g)) {
    let rel = m[0];
    const vendor = rel.match(/^vendor\/magento\/(module|framework)-?([a-z-]*)\/(.*)$/);
    if (vendor) {
      const name = vendor[2].split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
      rel = vendor[1] === 'framework' ? join('lib/internal/Magento/Framework', vendor[3]) : join('app/code/Magento', name, vendor[3]);
    }
    if (/\*|\.\.\./.test(rel) || /^app\/etc\/(env|config)\.php$/.test(rel)) continue; // generated at install
    if (!existsSync(join(SRC, rel))) report(`path ${m[0]}`, where);
  }
  // 5. bin/magento commands.
  for (const m of text.matchAll(/bin\/magento\s+([a-z][a-z0-9-]*(?::[a-z0-9-]+)+)/g))
    if (!colonWords.has(m[1])) report(`command ${m[1]}`, where);
  // 6. Identifiers inside inline `code` spans (and whole snippets): each word must occur in the source.
  const spans = code ? [text] : [...text.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
  for (const span of spans) {
    if (INVENTED.test(span)) continue;
    for (const w of span.matchAll(/[A-Za-z_][A-Za-z0-9_]{3,}/g)) {
      const id = w[0];
      // Only names that look like code: camelCase, snake_case or PascalCase with an inner capital.
      if (!/[a-z][A-Z]|_[a-z]|^[A-Z][a-z]+[A-Z]/.test(id)) continue;
      if (!words.has(id)) report(`identifier ${id}`, where);
    }
  }
}

const out = [...problems.entries()].sort(([a], [b]) => a.localeCompare(b));
for (const [what, wheres] of out) console.log(`${what}\n    ${[...wheres].slice(0, 4).join('; ')}${wheres.size > 4 ? ` (+${wheres.size - 4})` : ''}`);
console.log(`\ncheck-source: ${files.length} source files, ${texts.length} course texts, ${out.length} names to review`);
