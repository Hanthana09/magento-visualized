import { useMemo, useState } from 'react';
import { runChain, sortPlugins, type Op, type PluginDef } from './pluginChain';

/** The subject method: Vendor\Pricing\Calculator::calculate($amount) returns $amount × 1.2. */
const original = (x: number) => Math.round(x * 1.2 * 100) / 100;

type Row = PluginDef & { id: number };

const op = (kind: Op['kind'], n = 0): Op => ({ kind, n });

const presets: { label: string; plugins: Omit<Row, 'id'>[] }[] = [
  {
    label: 'Lesson example',
    plugins: [
      { name: 'Discount', sortOrder: 10, before: op('add', -10) },
      { name: 'Logger', sortOrder: 20, around: { proceed: true, op: op('none') } },
      { name: 'Fee', sortOrder: 30, after: op('add', 5) },
    ],
  },
  {
    label: 'No sortOrder runs first',
    plugins: [
      { name: 'Sorted', sortOrder: 10, after: op('add', 5) },
      { name: 'Unsorted', after: op('mul', 2) },
    ],
  },
  {
    label: 'Around skips $proceed',
    plugins: [
      { name: 'Cache', sortOrder: 10, around: { proceed: false, op: op('set', 42) } },
      { name: 'Fee', sortOrder: 20, before: op('add', 1), after: op('add', 5) },
    ],
  },
  {
    label: 'Around + after on one plugin',
    plugins: [
      { name: 'Wrapper', sortOrder: 10, around: { proceed: true, op: op('add', 1) }, after: op('mul', 10) },
      { name: 'Inner', sortOrder: 20, after: op('add', 100) },
    ],
  },
];

let nextId = 1;
const withIds = (ps: Omit<Row, 'id'>[]): Row[] => ps.map((p) => ({ ...p, id: nextId++ }));

function OpEditor({
  value,
  onChange,
  noneLabel,
  label,
}: {
  value: Op;
  onChange: (o: Op) => void;
  noneLabel: string;
  label: string;
}) {
  return (
    <span className="op-editor">
      <select aria-label={`${label} operation`} value={value.kind} onChange={(e) => onChange({ ...value, kind: e.target.value as Op['kind'] })}>
        <option value="none">{noneLabel}</option>
        <option value="add">+ n</option>
        <option value="mul">× n</option>
        <option value="set">= n</option>
      </select>
      {value.kind !== 'none' && (
        <input
          aria-label={`${label} n`}
          type="number"
          value={value.n}
          onChange={(e) => onChange({ ...value, n: Number(e.target.value) })}
        />
      )}
    </span>
  );
}

function PluginEditor({ row, onChange, onRemove }: { row: Row; onChange: (r: Row) => void; onRemove: () => void }) {
  const set = (patch: Partial<Row>) => onChange({ ...row, ...patch });
  return (
    <div className={`pg-plugin ${row.disabled ? 'off' : ''}`}>
      <div className="pg-plugin-head">
        <input aria-label="Plugin name" className="pg-name" value={row.name} onChange={(e) => set({ name: e.target.value.replace(/[^\w]/g, '') || 'Plugin' })} />
        <label>
          sortOrder
          <input
            aria-label={`${row.name} sortOrder`}
            type="number"
            placeholder="none"
            value={row.sortOrder ?? ''}
            onChange={(e) => set({ sortOrder: e.target.value === '' ? undefined : Number(e.target.value) })}
          />
        </label>
        <label className="pg-check">
          <input type="checkbox" checked={Boolean(row.disabled)} onChange={(e) => set({ disabled: e.target.checked })} />
          disabled
        </label>
        <button className="btn small" onClick={onRemove} aria-label={`Remove ${row.name}`}>
          ✕
        </button>
      </div>
      <div className="pg-methods">
        <label className="pg-check">
          <input type="checkbox" checked={Boolean(row.before)} onChange={(e) => set({ before: e.target.checked ? op('add', 0) : undefined })} />
          before
        </label>
        {row.before && <OpEditor label={`${row.name} before`} value={row.before} onChange={(o) => set({ before: o })} noneLabel="return null" />}
      </div>
      <div className="pg-methods">
        <label className="pg-check">
          <input
            type="checkbox"
            checked={Boolean(row.around)}
            onChange={(e) => set({ around: e.target.checked ? { proceed: true, op: op('none') } : undefined })}
          />
          around
        </label>
        {row.around && (
          <>
            <label className="pg-check">
              <input
                type="checkbox"
                checked={row.around.proceed}
                onChange={(e) => set({ around: { proceed: e.target.checked, op: e.target.checked ? op('none') : op('set', 0) } })}
              />
              calls $proceed
            </label>
            <OpEditor
              label={`${row.name} around`}
              value={row.around.op}
              onChange={(o) => set({ around: { ...row.around!, op: o } })}
              noneLabel={row.around.proceed ? 'return as is' : 'return 0'}
            />
          </>
        )}
      </div>
      <div className="pg-methods">
        <label className="pg-check">
          <input type="checkbox" checked={Boolean(row.after)} onChange={(e) => set({ after: e.target.checked ? op('add', 0) : undefined })} />
          after
        </label>
        {row.after && <OpEditor label={`${row.name} after`} value={row.after} onChange={(o) => set({ after: o })} noneLabel="return as is" />}
      </div>
    </div>
  );
}

export function PluginChainTool() {
  const [rows, setRows] = useState<Row[]>(() => withIds(presets[0].plugins));
  const [amount, setAmount] = useState(100);

  // Names must be unique, like plugin names on one type in di.xml.
  const named = useMemo(() => {
    const seen = new Map<string, number>();
    return rows.map((r) => {
      const k = seen.get(r.name) ?? 0;
      seen.set(r.name, k + 1);
      return k ? { ...r, name: `${r.name}${k + 1}` } : r;
    });
  }, [rows]);

  const { result, trace, levels } = useMemo(() => runChain(named, amount, original), [named, amount]);
  const sorted = sortPlugins(named);

  const update = (id: number, r: Row) => setRows((rs) => rs.map((x) => (x.id === id ? r : x)));

  return (
    <>
      <header className="lesson-head">
        <h1>Plugin chain simulator</h1>
        <p>
          Add <code>before</code>, <code>around</code> and <code>after</code> plugins to{' '}
          <code>Calculator::calculate($amount)</code>, which returns <code>$amount × 1.2</code>. The order follows
          Magento 2.4.7&apos;s <code>PluginListGenerator</code> and <code>Interceptor</code> code.
        </p>
      </header>

      <div className="pg-grid">
        <section className="card pg-config">
          <div className="pg-toolbar">
            <label>
              $amount
              <input aria-label="Amount" type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </label>
            <select
              aria-label="Load a preset"
              value=""
              onChange={(e) => {
                const p = presets[Number(e.target.value)];
                if (p) setRows(withIds(p.plugins));
              }}
            >
              <option value="">Load a preset…</option>
              {presets.map((p, i) => (
                <option key={p.label} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          {rows.map((r) => (
            <PluginEditor key={r.id} row={r} onChange={(x) => update(r.id, x)} onRemove={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} />
          ))}
          <button
            className="btn"
            onClick={() => setRows((rs) => [...rs, { id: nextId++, name: `Plugin${rs.length + 1}`, sortOrder: (rs.length + 1) * 10, after: op('add', 1) }])}
          >
            + Add plugin
          </button>
        </section>

        <section className="pg-output">
          <div className="card">
            <div className="step-meta">
              <span>Result</span>
              <span>original alone: {original(amount)}</span>
            </div>
            <div className="pg-result" data-testid="pg-result">
              {result}
            </div>
          </div>

          <div className="card">
            <div className="step-meta">
              <span>Sorted order</span>
              <span>sortOrder ascending · none = first</span>
            </div>
            <ol className="pg-sorted">
              {sorted.map((p) => (
                <li key={p.name}>
                  <b>{p.name}</b> <span>{p.sortOrder ?? 'no sortOrder'}</span>
                  <em>{[p.before && 'before', p.around && 'around', p.after && 'after'].filter(Boolean).join(' · ') || 'no methods'}</em>
                </li>
              ))}
              {sorted.length === 0 && <li>No enabled plugins: the original method runs alone.</li>}
            </ol>
          </div>

          <div className="card">
            <div className="step-meta">
              <span>Levels</span>
              <span>each around opens one</span>
            </div>
            <ul className="pg-levels">
              {[...levels.entries()].map(([key, lv]) => (
                <li key={key}>
                  <code>{key === '__self' ? 'outermost' : `inside ${key}`}</code> before [{lv.before.join(', ')}] → {lv.around ? `around ${lv.around}` : 'original'} → after [
                  {lv.after.join(', ')}]
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <div className="step-meta">
              <span>Call trace</span>
              <span>{trace.length} steps</span>
            </div>
            <ol className="pg-trace" data-testid="pg-trace">
              {trace.map((t, i) => (
                <li key={i} className={`t-${t.kind}`} style={{ paddingLeft: 8 + t.depth * 18 }}>
                  {t.text}
                </li>
              ))}
            </ol>
          </div>

          <div className="card">
            <div className="step-meta">
              <span>di.xml</span>
              <span>what you would declare</span>
            </div>
            <pre className="pg-xml" tabIndex={0} aria-label="Generated di.xml">
              {`<type name="Vendor\\Pricing\\Calculator">\n${named
                .map(
                  (p) =>
                    `    <plugin name="${p.name.toLowerCase()}" type="Vendor\\Pricing\\Plugin\\${p.name}"${
                      p.sortOrder !== undefined ? ` sortOrder="${p.sortOrder}"` : ''
                    }${p.disabled ? ' disabled="true"' : ''}/>`,
                )
                .join('\n')}\n</type>`}
            </pre>
            <p className="pg-note">
              Magento finds each plugin&apos;s methods by prefix: <code>beforeCalculate</code>, <code>aroundCalculate</code>, <code>afterCalculate</code>.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
