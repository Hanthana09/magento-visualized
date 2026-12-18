import { useMemo, useState } from 'react';
import { CodePanel } from '../components/CodePanel';
import {
  ENTITY_TABLE,
  filterOptions,
  productAttributes,
  runEavQuery,
  valueRows,
  valueTable,
} from './eavSql';

const eavAttributes = productAttributes.filter((a) => a.backendType !== 'static');
const valueTables = [...new Set(eavAttributes.map(valueTable))];
const codeById = new Map(productAttributes.map((a) => [a.id, a.code]));

type FilterRow = { id: number; code: string; value: string };
let nextId = 1;

export function EavExplorer() {
  const [select, setSelect] = useState<string[]>(['name', 'status']);
  const [filters, setFilters] = useState<FilterRow[]>([]);
  const [storeId, setStoreId] = useState<0 | 1>(0);
  const [pageSize, setPageSize] = useState(20);

  const result = useMemo(() => runEavQuery({ select, filters, storeId, pageSize }), [select, filters, storeId, pageSize]);

  const columns = [
    'entity_id',
    'sku',
    'type_id',
    ...new Set([...filters.map((f) => f.code).filter((c) => eavAttributes.some((a) => a.code === c)), ...select]),
  ];
  const hit = new Set(result.valueHits.map((h) => `${h.attribute_id}:${h.entity_id}:${h.store_id}`));

  const toggle = (code: string) =>
    setSelect((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));
  const addFilter = () => setFilters((fs) => [...fs, { id: nextId++, code: 'status', value: filterOptions('status')[0] }]);
  const setFilter = (id: number, patch: Partial<FilterRow>) =>
    setFilters((fs) =>
      fs.map((f) => {
        if (f.id !== id) return f;
        const next = { ...f, ...patch };
        if (patch.code) next.value = filterOptions(patch.code)[0];
        return next;
      }),
    );

  return (
    <>
      <header className="lesson-head">
        <h1>EAV explorer</h1>
        <p>
          Build a product collection with <code>addAttributeToSelect()</code> and <code>addAttributeToFilter()</code>{' '}
          and see the SQL it runs, modelled on Magento 2.4.7&apos;s EAV and Catalog collection classes. The four products
          and the attribute ids are sample data; SQL is shown without identifier quoting.
        </p>
      </header>

      <div className="pg-grid eav">
        <section className="card pg-config">
          <div className="pg-field">
            <span className="pg-label">Store</span>
            <label className="pg-check">
              <input type="radio" name="store" checked={storeId === 0} onChange={() => setStoreId(0)} />
              0 (default values)
            </label>
            <label className="pg-check">
              <input type="radio" name="store" checked={storeId === 1} onChange={() => setStoreId(1)} />
              store view 1
            </label>
          </div>

          <div className="pg-field">
            <span className="pg-label">addAttributeToSelect</span>
            {eavAttributes.map((a) => (
              <label key={a.code} className="pg-check">
                <input type="checkbox" checked={select.includes(a.code)} onChange={() => toggle(a.code)} />
                {a.code} <em className="pg-type">{a.backendType}</em>
              </label>
            ))}
            <span className="pg-hint">sku and type_id are static columns, always in e.*</span>
          </div>

          <div className="pg-field">
            <span className="pg-label">addAttributeToFilter (eq)</span>
            {filters.map((f) => (
              <div key={f.id} className="pg-methods">
                <select aria-label="Filter attribute" value={f.code} onChange={(e) => setFilter(f.id, { code: e.target.value })}>
                  {productAttributes.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code}
                    </option>
                  ))}
                </select>
                =
                <select aria-label={`${f.code} value`} value={f.value} onChange={(e) => setFilter(f.id, { value: e.target.value })}>
                  {filterOptions(f.code).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <button className="btn small" aria-label={`Remove ${f.code} filter`} onClick={() => setFilters((fs) => fs.filter((x) => x.id !== f.id))}>
                  ✕
                </button>
              </div>
            ))}
            <button className="btn" onClick={addFilter}>
              + Add filter
            </button>
          </div>

          <label className="pg-field-inline">
            setPageSize
            <input aria-label="Page size" type="number" min={1} value={pageSize} onChange={(e) => setPageSize(Math.max(1, Number(e.target.value) || 1))} />
          </label>
        </section>

        <section className="pg-output">
          <div className="pg-stats">
            <div className="card">
              <div className="pg-result" data-testid="eav-joins">{result.joins}</div>
              <span className="pg-hint">joins in the main query</span>
            </div>
            <div className="card">
              <div className="pg-result" data-testid="eav-unions">{result.unions}</div>
              <span className="pg-hint">SELECTs in the values query</span>
            </div>
            <div className="card">
              <div className="pg-result" data-testid="eav-items">{result.items.length}</div>
              <span className="pg-hint">products loaded</span>
            </div>
          </div>

          <CodePanel file="1. the collection's SELECT (simplified)" lang="sql" snippet={result.mainSql} />
          {result.valuesSql ? (
            <CodePanel file="2. _loadAttributes(): values for those ids (simplified)" lang="sql" snippet={result.valuesSql} />
          ) : (
            <p className="pg-note card">
              2. No values query: {result.entityIds.length === 0 ? 'the main query found no products.' : 'no selected EAV attribute is left to load (filtered attributes come from their join).'}
            </p>
          )}

          <div className="card">
            <div className="step-meta">
              <span>Collection items</span>
              <span>what each product&apos;s getData() holds</span>
            </div>
            <div className="pg-table-wrap" tabIndex={0} role="region" aria-label="Items loaded">
              <table className="pg-table" data-testid="eav-result">
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((it) => (
                    <tr key={it.entity_id}>
                      {columns.map((c) => (
                        <td key={c} className={it[c] === undefined ? 'empty' : ''}>
                          {it[c] ?? 'null'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="step-meta">
              <span>Value tables</span>
              <span>highlighted rows were read by query 2</span>
            </div>
            {valueTables.map((t) => (
              <div key={t} className="pg-table-wrap" tabIndex={0} role="region" aria-label={`Rows read from ${t}`}>
                <div className="pg-table-title">{t}</div>
                <table className="pg-table">
                  <thead>
                    <tr>
                      <th>value_id</th>
                      <th>attribute_id</th>
                      <th>store_id</th>
                      <th>entity_id</th>
                      <th>value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {valueRows(t).map((r) => (
                      <tr key={r.value_id} className={hit.has(`${r.attribute_id}:${r.entity_id}:${r.store_id}`) ? 'hit' : ''}>
                        <td>{r.value_id}</td>
                        <td>
                          {r.attribute_id} <em className="pg-type">{codeById.get(r.attribute_id)}</em>
                        </td>
                        <td>{r.store_id}</td>
                        <td>{r.entity_id}</td>
                        <td>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="pg-note">
              {ENTITY_TABLE} holds entity_id, sku and type_id. Value table = entity table + &apos;_&apos; + backend_type.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
