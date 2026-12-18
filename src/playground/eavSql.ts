/**
 * A small model of how a Magento 2.4.7 product collection reads EAV data, used by the EAV lesson
 * and the EAV explorer. It builds the SQL text the way these methods do, and runs the same
 * semantics over a tiny in-memory catalog:
 *
 *   Eav\Model\Entity\Collection\AbstractCollection::_initSelect, addAttributeToFilter,
 *     _getAttributeConditionSql, _addAttributeJoin (alias at_<code>), _loadAttributes (one statement per
 *     backend table; varchar/int/decimal/text/datetime grouped with UNION ALL by ResourceModel\Helper)
 *   Catalog\Model\ResourceModel\Collection\AbstractCollection::_joinAttributeToSelect (store-aware
 *     at_<code>_default + at_<code> join), _getLoadAttributesSelect, _addLoadAttributesSelectValues
 *   Eav\Setup\EavSetup (value table = entity table + '_' + backend_type)
 *
 * SQL is shown without identifier quoting, and the joined filter column is shown only for filters.
 * Attribute ids come from eav_attribute and differ per install; the ones here are illustrative.
 * Open Source uses entity_id as the link field; Adobe Commerce with staging uses row_id.
 */

type BackendType = 'static' | 'varchar' | 'int' | 'decimal' | 'text' | 'datetime';
type Scope = 'global' | 'website' | 'store';

type EavAttribute = { code: string; id: number; backendType: BackendType; scope: Scope };

export const ENTITY_TABLE = 'catalog_product_entity';

/** Scopes as installed by Catalog\Setup\CategorySetup (2.4.7). */
export const productAttributes: EavAttribute[] = [
  { code: 'sku', id: 74, backendType: 'static', scope: 'global' },
  { code: 'type_id', id: 0, backendType: 'static', scope: 'global' },
  { code: 'name', id: 73, backendType: 'varchar', scope: 'store' },
  { code: 'description', id: 75, backendType: 'text', scope: 'store' },
  { code: 'status', id: 97, backendType: 'int', scope: 'website' },
  { code: 'visibility', id: 99, backendType: 'int', scope: 'store' },
  { code: 'news_from_date', id: 94, backendType: 'datetime', scope: 'website' },
];

const attr = (code: string) => {
  const a = productAttributes.find((x) => x.code === code);
  if (!a) throw new Error(`unknown attribute ${code}`);
  return a;
};

export const valueTable = (a: EavAttribute) => `${ENTITY_TABLE}_${a.backendType}`;

/* ---------------- sample catalog: store 0 = default (admin) values, store 1 = a store view ---------------- */

type Entity = { entity_id: number; sku: string; type_id: string };

export const entities: Entity[] = [
  { entity_id: 1, sku: 'TEE-1', type_id: 'simple' },
  { entity_id: 2, sku: 'TEE-2', type_id: 'simple' },
  { entity_id: 3, sku: 'BAG-1', type_id: 'simple' },
  { entity_id: 4, sku: 'KIT-1', type_id: 'bundle' },
];

/** attribute code → entity id → store id → value */
const values: Record<string, Record<number, Record<number, string>>> = {
  name: {
    1: { 0: 'Basic Tee', 1: 'Basic T-Shirt' },
    2: { 0: 'Striped Tee' },
    3: { 0: 'Tote Bag', 1: 'Tote' },
    4: { 0: 'Starter Kit' },
  },
  description: { 1: { 0: 'Soft cotton tee' }, 2: { 0: 'Striped cotton tee' }, 3: { 0: 'Canvas tote' } },
  status: { 1: { 0: '1' }, 2: { 0: '1', 1: '2' }, 3: { 0: '1' }, 4: { 0: '1' } },
  visibility: { 1: { 0: '4' }, 2: { 0: '4' }, 3: { 0: '1' }, 4: { 0: '4' } },
  news_from_date: { 3: { 0: '2026-01-05 00:00:00' } },
};

type ValueRow = { value_id: number; attribute_id: number; store_id: number; entity_id: number; value: string };

/** All rows of one value table, value_id assigned in insertion order. */
export function valueRows(table: string): ValueRow[] {
  const rows: ValueRow[] = [];
  for (const a of productAttributes.filter((x) => x.backendType !== 'static' && valueTable(x) === table)) {
    for (const [eid, byStore] of Object.entries(values[a.code] ?? {}))
      for (const [sid, value] of Object.entries(byStore))
        rows.push({ value_id: 0, attribute_id: a.id, store_id: Number(sid), entity_id: Number(eid), value });
  }
  return rows.map((r, i) => ({ ...r, value_id: i + 1 }));
}

const stored = (code: string, eid: number, sid: number): string | undefined => values[code]?.[eid]?.[sid];

/** The values a filter can pick from, per attribute. */
export function filterOptions(code: string): string[] {
  const a = attr(code);
  const vs =
    a.backendType === 'static'
      ? entities.map((e) => String(e[code as 'sku' | 'type_id']))
      : Object.values(values[code] ?? {}).flatMap((s) => Object.values(s));
  return [...new Set(vs)].sort();
}

/* ---------------- query building and evaluation ---------------- */

export type EavQuery = {
  /** Attributes passed to addAttributeToSelect(), in order. */
  select: string[];
  /** addAttributeToFilter($code, ['eq' => $value]), in order. */
  filters: { code: string; value: string }[];
  storeId: 0 | 1;
  pageSize: number;
};

type EavResult = {
  /** The collection's own SELECT (filters become joins). */
  mainSql: string;
  /** _loadAttributes() statement, or null when it does not run. */
  valuesSql: string | null;
  /** Rows the main query returns. */
  entityIds: number[];
  /** Rows the values query returns. */
  valueHits: { attribute_id: number; entity_id: number; store_id: number; value: string; code: string }[];
  /** Assembled products, as the collection's items would hold them. */
  items: Record<string, string>[];
  /** Number of joined tables in the main query. */
  joins: number;
  /** Statements glued by UNION ALL in the values query. */
  unions: number;
};

const q = (v: string) => `'${v.replace(/'/g, "''")}'`;

/** Effective value at a store, as the store-aware queries resolve it: the store row if any, else store 0. */
function resolved(code: string, eid: number, storeId: number): { value: string; store: number } | undefined {
  if (storeId !== 0) {
    const s = stored(code, eid, storeId);
    if (s !== undefined) return { value: s, store: storeId };
  }
  const d = stored(code, eid, 0);
  return d === undefined ? undefined : { value: d, store: 0 };
}

export function runEavQuery(query: EavQuery): EavResult {
  const { storeId } = query;
  const joinLines: string[] = [];
  const where: string[] = [];
  const columns = ['e.*'];
  const filtered = new Set<string>();

  // addAttributeToFilter: static → condition on e.<code>; otherwise _addAttributeJoin (once per attribute).
  for (const f of query.filters) {
    const a = attr(f.code);
    if (a.backendType === 'static') {
      where.push(`(e.${a.code} = ${q(f.value)})`);
      continue;
    }
    const t = `at_${a.code}`;
    const table = valueTable(a);
    if (!filtered.has(a.code)) {
      filtered.add(a.code);
      const base = `(${t}.entity_id = e.entity_id) AND (${t}.attribute_id = ${q(String(a.id))})`;
      if (storeId !== 0 && a.scope !== 'global') {
        const d = `${t}_default`;
        joinLines.push(
          `INNER JOIN ${table} AS ${d}\n  ON ${base.split(t).join(d)} AND ${d}.store_id = 0`,
          `LEFT JOIN ${table} AS ${t}\n  ON ${base} AND (${t}.store_id = ${storeId})`,
        );
        columns.push(`IF(${t}.value_id > 0, ${t}.value, ${d}.value) AS ${a.code}`);
      } else {
        joinLines.push(`INNER JOIN ${table} AS ${t}\n  ON ${base} AND (${t}.store_id = 0)`);
        columns.push(`${t}.value AS ${a.code}`);
      }
    }
    const field = storeId !== 0 && a.scope !== 'global' ? `IF(${t}.value_id > 0, ${t}.value, ${t}_default.value)` : `${t}.value`;
    where.push(`(${field} = ${q(f.value)})`);
  }

  const mainSql = [
    `SELECT ${columns.join(',\n       ')}`,
    `FROM ${ENTITY_TABLE} AS e`,
    ...joinLines,
    ...(where.length ? [`WHERE ${where.join('\n  AND ')}`] : []),
    `LIMIT ${query.pageSize}`,
  ].join('\n');

  // Evaluate the main query.
  const entityIds = entities
    .filter((e) =>
      query.filters.every((f) => {
        const a = attr(f.code);
        if (a.backendType === 'static') return String(e[f.code as 'sku' | 'type_id']) === f.value;
        // Store-aware filters INNER JOIN the default row, so a product needs a store 0 value.
        if (stored(f.code, e.entity_id, 0) === undefined) return false;
        const v = storeId !== 0 && a.scope !== 'global' ? resolved(f.code, e.entity_id, storeId)?.value : stored(f.code, e.entity_id, 0);
        return v === f.value;
      }),
    )
    .slice(0, query.pageSize)
    .map((e) => e.entity_id);

  // _loadAttributes: selected, non-static, not already joined by a filter; grouped by value table.
  const loadable = query.select.map(attr).filter((a) => a.backendType !== 'static' && !filtered.has(a.code));
  const byTable = new Map<string, EavAttribute[]>();
  for (const a of loadable) byTable.set(valueTable(a), [...(byTable.get(valueTable(a)) ?? []), a]);

  const ids = entityIds.join(', ');
  const statements = [...byTable.entries()].map(([table, as]) => {
    const attrIds = as.map((a) => a.id).join(', ');
    return storeId === 0
      ? [
          `SELECT t_d.attribute_id, e.entity_id, t_d.value`,
          `FROM ${table} AS t_d`,
          `INNER JOIN ${ENTITY_TABLE} AS e ON e.entity_id = t_d.entity_id`,
          `WHERE (e.entity_id IN (${ids})) AND (attribute_id IN (${attrIds})) AND (store_id = 0)`,
        ].join('\n')
      : [
          `SELECT t_d.attribute_id, e.entity_id, t_d.value AS default_value, t_s.value AS store_value,`,
          `       IF(t_s.value_id IS NULL, t_d.value, t_s.value) AS value`,
          `FROM ${table} AS t_d`,
          `INNER JOIN ${ENTITY_TABLE} AS e ON e.entity_id = t_d.entity_id`,
          `LEFT JOIN ${table} AS t_s ON t_s.attribute_id = t_d.attribute_id`,
          `  AND t_s.entity_id = t_d.entity_id AND t_s.store_id = ${storeId}`,
          `WHERE (e.entity_id IN (${ids})) AND (t_d.attribute_id IN (${attrIds}))`,
          `  AND (t_d.store_id = IFNULL(t_s.store_id, 0))`,
        ].join('\n');
  });
  const runsValues = entityIds.length > 0 && statements.length > 0;
  const valuesSql = runsValues ? statements.join('\nUNION ALL\n') : null;

  const valueHits = runsValues
    ? loadable.flatMap((a) =>
        entityIds.flatMap((eid) => {
          const r = storeId === 0 ? (stored(a.code, eid, 0) !== undefined ? { value: stored(a.code, eid, 0)!, store: 0 } : undefined) : resolved(a.code, eid, storeId);
          return r ? [{ attribute_id: a.id, entity_id: eid, store_id: r.store, value: r.value, code: a.code }] : [];
        }),
      )
    : [];

  // Items: every column of e.*, the joined filter columns, then the loaded values.
  const items = entityIds.map((eid) => {
    const e = entities.find((x) => x.entity_id === eid)!;
    const item: Record<string, string> = { entity_id: String(eid), sku: e.sku, type_id: e.type_id };
    for (const code of filtered) {
      const a = attr(code);
      const r = storeId !== 0 && a.scope !== 'global' ? resolved(code, eid, storeId) : resolved(code, eid, 0);
      if (r) item[code] = r.value;
    }
    for (const h of valueHits.filter((x) => x.entity_id === eid)) item[h.code] = h.value;
    return item;
  });

  return {
    mainSql,
    valuesSql,
    entityIds,
    valueHits,
    items,
    joins: joinLines.length,
    unions: runsValues ? statements.length : 0,
  };
}
