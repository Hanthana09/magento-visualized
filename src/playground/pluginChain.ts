/**
 * A faithful model of how Magento 2.4.7 orders and runs plugins.
 *
 * Ported from:
 *   lib/internal/Magento/Framework/Interception/PluginListGenerator.php::inheritPlugins
 *     - plugins sorted by sortOrder ascending; a missing sortOrder counts as PHP_INT_MIN
 *       (uasort is stable in PHP 8, so ties keep declaration order)
 *     - disabled plugins are dropped after sorting
 *     - walking the sorted list, an `around` method opens a new nesting level; `before`
 *       and `after` methods attach to the level that is current *before* that update
 *   lib/internal/Magento/Framework/Interception/Interceptor.php::___callPlugins
 *     - per level: befores in order (a non-null return replaces the arguments), then the
 *       level's around (which may call $proceed to enter the next level) or the original
 *       method, then afters in order (each return value replaces the result)
 */

export type Op = { kind: 'none' | 'add' | 'mul' | 'set'; n: number };

export type PluginDef = {
  name: string;
  /** Omitted = no sortOrder attribute in di.xml. */
  sortOrder?: number;
  disabled?: boolean;
  before?: Op;
  around?: { proceed: boolean; op: Op };
  after?: Op;
};

type Level = { before: string[]; around?: string; after: string[] };

type TraceEntry = {
  depth: number;
  kind: 'before' | 'around-enter' | 'around-exit' | 'original' | 'after';
  plugin?: string;
  text: string;
};

const applyOp = (op: Op, x: number): number => {
  const r = op.kind === 'add' ? x + op.n : op.kind === 'mul' ? x * op.n : op.kind === 'set' ? op.n : x;
  return Math.round(r * 100) / 100;
};

/** Sorted, enabled plugins, as inheritPlugins leaves them. */
export function sortPlugins(plugins: PluginDef[]): PluginDef[] {
  const key = (p: PluginDef) => p.sortOrder ?? Number.NEGATIVE_INFINITY;
  return plugins
    .map((p, i) => ({ p, i }))
    .sort((a, b) => key(a.p) - key(b.p) || a.i - b.i)
    .map(({ p }) => p)
    .filter((p) => !p.disabled);
}

/** Levels keyed by the around plugin that opens them ('__self' is the outermost). */
function buildLevels(plugins: PluginDef[]): Map<string, Level> {
  const levels = new Map<string, Level>();
  const level = (k: string) => {
    if (!levels.has(k)) levels.set(k, { before: [], after: [] });
    return levels.get(k)!;
  };
  level('__self');
  let last = '__self';
  for (const p of sortPlugins(plugins)) {
    const current = level(last);
    if (p.around) {
      current.around = p.name;
      last = p.name;
    }
    if (p.before) current.before.push(p.name);
    if (p.after) current.after.push(p.name);
  }
  return levels;
}

export function runChain(
  plugins: PluginDef[],
  input: number,
  original: (x: number) => number,
  method = 'calculate',
): { result: number; trace: TraceEntry[]; levels: Map<string, Level> } {
  const levels = buildLevels(plugins);
  const byName = new Map(plugins.map((p) => [p.name, p]));
  const cap = method[0].toUpperCase() + method.slice(1);
  const trace: TraceEntry[] = [];

  const next = (levelKey: string, arg: number, depth: number): number => {
    const lv = levels.get(levelKey) ?? { before: [], after: [] };
    for (const name of lv.before) {
      const op = byName.get(name)!.before!;
      const out = op.kind === 'none' ? null : applyOp(op, arg);
      trace.push({
        depth,
        kind: 'before',
        plugin: name,
        text: `${name}::before${cap}(${arg}) → ${out === null ? 'null (arguments unchanged)' : `[${out}]`}`,
      });
      if (out !== null) arg = out;
    }
    let result: number;
    if (lv.around) {
      const p = byName.get(lv.around)!.around!;
      trace.push({ depth, kind: 'around-enter', plugin: lv.around, text: `${lv.around}::around${cap}(${arg})` });
      if (p.proceed) {
        const inner = next(lv.around, arg, depth + 1);
        result = applyOp(p.op, inner);
        trace.push({
          depth,
          kind: 'around-exit',
          plugin: lv.around,
          text: `${lv.around}: $proceed(${arg}) returned ${inner}, returns ${result}`,
        });
      } else {
        result = applyOp(p.op, 0);
        trace.push({
          depth,
          kind: 'around-exit',
          plugin: lv.around,
          text: `${lv.around}: never calls $proceed, returns ${result}`,
        });
      }
    } else {
      result = original(arg);
      trace.push({ depth, kind: 'original', text: `original ${method}(${arg}) → ${result}` });
    }
    for (const name of lv.after) {
      const op = byName.get(name)!.after!;
      const out = applyOp(op, result);
      trace.push({ depth, kind: 'after', plugin: name, text: `${name}::after${cap}(${result}, ${arg}) → ${out}` });
      result = out;
    }
    return result;
  };

  const result = next('__self', input, 0);
  return { result, trace, levels };
}
