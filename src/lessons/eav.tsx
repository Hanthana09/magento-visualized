// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/etc/db_schema.xml (catalog_product_entity static columns: sku, type_id, attribute_set_id)
//   app/code/Magento/Catalog/Setup/CategorySetup.php (backend types and scopes of name, description, status,
//     visibility, news_from_date; sku is static)
//   app/code/Magento/Eav/Setup/EavSetup.php (value table = entity table . '_' . backend_type)
//   app/code/Magento/Eav/Model/Entity/Collection/AbstractCollection.php (_initSelect, addAttributeToSelect,
//     addAttributeToFilter, _addAttributeJoin with alias at_<code>, _loadAttributes)
//   app/code/Magento/Eav/Model/ResourceModel/Helper.php (varchar, text, decimal, datetime, int grouped by UNION ALL)
//   app/code/Magento/Catalog/Model/ResourceModel/Collection/AbstractCollection.php (store-aware
//     _getLoadAttributesSelect, _addLoadAttributesSelectValues, _joinAttributeToSelect)
//   app/code/Magento/Catalog/Model/ResourceModel/Product/Collection.php::_initSelect, isEnabledFlat
//   app/code/Magento/Catalog/Model/Indexer/AbstractFlatState.php, Product/Flat/State.php::isAvailable,
//     etc/frontend/di.xml (isAvailable=true only in frontend), etc/config.xml (flat_catalog_product = 0)
//   app/code/Magento/Catalog/Helper/Product/Flat/Indexer.php (getAttributeCodes, getFlatTableName)
// The sample products and attribute ids are invented; the SQL comes from src/playground/eavSql.ts,
// a model of the methods above (checked by npm run validate).
import type { Lesson, SceneProps } from '../types';
import { Table, type TableRow } from '../scene/primitives';
import {
  ENTITY_TABLE,
  entities,
  productAttributes,
  runEavQuery,
  valueRows,
  type EavQuery,
} from '../playground/eavSql';

type Slot = 'int' | 'result0' | 'result1' | 'flat';

type EavScene = {
  /** Highlighted rows, by id (a<attribute_id>, e<entity_id>, v<value_id>, r<entity_id>). */
  hl: string[];
  /** What the fourth table shows. */
  slot: Slot;
};

const attrRows = productAttributes
  .filter((a) => a.code !== 'type_id' && a.code !== 'visibility')
  .map((a) => ({ id: `a${a.code}`, cells: [String(a.id), a.code, a.backendType] }));

const entityRows = entities.map((e) => ({ id: `e${e.entity_id}`, cells: [String(e.entity_id), e.sku, e.type_id] }));

const varchar = valueRows(`${ENTITY_TABLE}_varchar`);
const varcharRows = (compact: boolean) =>
  varchar.map((r) => ({
    id: `v${r.value_id}`,
    cells: compact
      ? [String(r.attribute_id), String(r.store_id), String(r.entity_id), r.value]
      : [String(r.value_id), String(r.attribute_id), String(r.store_id), String(r.entity_id), r.value],
  }));

const intRows = valueRows(`${ENTITY_TABLE}_int`)
  .filter((r) => r.attribute_id === 97)
  .map((r) => ({ id: `i${r.value_id}`, cells: [String(r.attribute_id), String(r.store_id), String(r.entity_id), r.value] }));

const resultFor = (storeId: 0 | 1) =>
  runEavQuery({ select: ['name', 'status'], filters: [], storeId, pageSize: 20 }).items.map((i) => ({
    id: `r${i.entity_id}`,
    cells: [i.entity_id, i.sku, i.name ?? '', i.status ?? ''],
  }));

const flatRows = runEavQuery({ select: ['name', 'status', 'visibility'], filters: [], storeId: 1, pageSize: 20 }).items.map(
  (i) => ({ id: `f${i.entity_id}`, cells: [i.entity_id, i.sku, i.name ?? '', i.status ?? '', i.visibility ?? ''] }),
);

const slots: Record<Slot, { title: string; columns: string[]; widths: number[]; cw: number[]; rows: TableRow[] }> = {
  int: {
    title: `${ENTITY_TABLE}_int (status only)`,
    columns: ['attribute_id', 'store_id', 'entity_id', 'value'],
    widths: [120, 100, 100, 100],
    cw: [100, 86, 90, 100],
    rows: intRows,
  },
  result0: {
    title: 'collection items, store 0 (default values)',
    columns: ['entity_id', 'sku', 'name', 'status'],
    widths: [100, 100, 220, 80],
    cw: [80, 80, 150, 66],
    rows: resultFor(0),
  },
  result1: {
    title: 'collection items, store view 1',
    columns: ['entity_id', 'sku', 'name', 'status'],
    widths: [100, 100, 220, 80],
    cw: [80, 80, 150, 66],
    rows: resultFor(1),
  },
  flat: {
    title: 'catalog_product_flat_1 (one row per product)',
    columns: ['entity_id', 'sku', 'name', 'status', 'visibility'],
    widths: [90, 90, 160, 80, 100],
    cw: [60, 62, 108, 58, 88],
    rows: flatRows,
  },
};

const mark = (rows: TableRow[], hl: string[]): TableRow[] =>
  rows.map((r) => ({ ...r, status: hl.includes(r.id) ? 'active' : 'idle' }));

function EavSceneView({ state, compact }: SceneProps<EavScene>) {
  const slot = slots[state.slot];
  return (
    <svg viewBox={compact ? '0 0 400 740' : '0 0 1000 440'} className="scene" role="img" aria-label="EAV tables for products">
      <Table
        x={compact ? 12 : 16}
        y={compact ? 6 : 8}
        title="eav_attribute"
        columns={['attribute_id', 'attribute_code', 'backend_type']}
        widths={compact ? [100, 146, 130] : [110, 150, 120]}
        rows={mark(attrRows, state.hl)}
      />
      <Table
        x={compact ? 12 : 16}
        y={compact ? 190 : 196}
        title={ENTITY_TABLE}
        columns={['entity_id', 'sku', 'type_id']}
        widths={compact ? [100, 146, 130] : [110, 150, 120]}
        rows={mark(entityRows, state.hl)}
      />
      <Table
        x={compact ? 12 : 420}
        y={compact ? 348 : 8}
        title={`${ENTITY_TABLE}_varchar`}
        columns={compact ? ['attribute_id', 'store_id', 'entity_id', 'value'] : ['value_id', 'attribute_id', 'store_id', 'entity_id', 'value']}
        widths={compact ? [100, 76, 80, 120] : [80, 110, 90, 90, 194]}
        rows={mark(varcharRows(compact), state.hl)}
      />
      <Table
        key={state.slot}
        x={compact ? 12 : 420}
        y={compact ? 556 : 222}
        title={slot.title}
        columns={slot.columns}
        widths={compact ? slot.cw : slot.widths}
        rows={mark(slot.rows, state.hl)}
      />
    </svg>
  );
}

const allIds = [
  ...attrRows.map((r) => r.id),
  ...entityRows.map((r) => r.id),
  ...varchar.map((r) => `v${r.value_id}`),
  ...Object.values(slots).flatMap((s) => s.rows.map((r) => r.id)),
];

/** SQL from the EAV model, with the focus put on the lines that contain `needle`. */
function sql(query: EavQuery, part: 'main' | 'values', needles: string[]) {
  const r = runEavQuery(query);
  const snippet = (part === 'main' ? r.mainSql : r.valuesSql) ?? '';
  const lines = snippet.split('\n');
  const focus = lines.flatMap((l, i) => (needles.some((n) => l.includes(n)) ? [i + 1] : []));
  return { snippet, focus };
}

const loadSql = sql({ select: ['name', 'status'], filters: [], storeId: 0, pageSize: 20 }, 'values', ['UNION ALL']);
const storeSql = sql({ select: ['name'], filters: [], storeId: 1, pageSize: 20 }, 'values', ['IF(t_s', 'IFNULL']);
const filterSql = sql(
  { select: ['name'], filters: [{ code: 'status', value: '1' }, { code: 'visibility', value: '4' }], storeId: 1, pageSize: 20 },
  'main',
  ['JOIN'],
);

const nameRows = varchar.filter((r) => r.attribute_id === 73);

export const eav: Lesson<EavScene> = {
  id: 'eav',
  title: 'EAV: Entity, Attribute, Value',
  summary:
    'How products store hundreds of attributes as rows instead of columns, what SQL a product collection runs as a result, and what flat tables trade for speed.',
  minutes: 8,
  learn: [
    'Why product attributes are stored as rows, not columns',
    "How an attribute's backend_type picks its value table",
    'What one value row holds',
    'How store-view values override the default',
    'What SQL a product collection runs, and why it gets slow',
    'What flat tables trade for speed',
  ],
  Scene: EavSceneView,
  nodeIds: [...new Set(allIds)],
  refs: (s) => s.hl,
  steps: [
    {
      title: 'Columns that keep changing',
      kind: 'Concept',
      body: [
        'Merchants add product attributes from the admin (colour, material, voltage) and each can differ per store view. A column per attribute per store would mean altering a huge table every time.',
        'EAV turns attributes into data: the **entity** is the product, the **attribute** is a row in `eav_attribute`, and each **value** is a row in a value table. Products, categories, customers and addresses use it.',
      ],
      scene: { hl: [], slot: 'int' },
      learn: 0,
    },
    {
      title: 'The entity table',
      kind: 'Concept',
      body: [
        '`catalog_product_entity` holds one row per product and only the **static** attributes, which are real columns: `sku`, `type_id`, `attribute_set_id` and timestamps.',
        'Everything else (even `name` and `status`) lives in value tables keyed by `entity_id`. On Adobe Commerce with content staging the key is `row_id` instead.',
      ],
      scene: { hl: entityRows.map((r) => r.id), slot: 'int' },
    },
    {
      title: 'backend_type picks the table',
      kind: 'Code',
      body: [
        'Each attribute row in `eav_attribute` has a `backend_type`: `static`, `varchar`, `int`, `decimal`, `text` or `datetime`.',
        'The value table name is the entity table plus that type: `name` lives in `catalog_product_entity_varchar`, `status` in `catalog_product_entity_int`.',
      ],
      scene: { hl: attrRows.map((r) => r.id), slot: 'int' },
      code: {
        file: 'Magento\\Eav\\Setup\\EavSetup::getAttributeTable() (excerpt)',
        lang: 'php',
        snippet: `$table = $this->getEntityType($entityTypeId, 'entity_table');
if ($result['backend_type'] != 'static') {
    $table .= '_' . $result['backend_type'];
}`,
        focus: [3],
      },
      learn: 1,
    },
    {
      title: 'One row per value',
      kind: 'Concept',
      body: [
        'A value row is `(attribute_id, store_id, entity_id, value)`. Four product names take six rows here, because two products also have a store-view name.',
        'No row means no value: a missing description is simply absent, so the tables stay sparse.',
      ],
      stat: { value: `${varchar.length}`, label: 'rows in the varchar table for 4 products and 1 attribute' },
      scene: { hl: [...nameRows.map((r) => `v${r.value_id}`), 'aname'], slot: 'int' },
      learn: 2,
    },
    {
      title: 'Store view overrides',
      kind: 'Code',
      body: [
        '`store_id = 0` holds the default; a row for store 1 overrides it in that store view only. Product 1 is "Basic Tee" by default and "Basic T-Shirt" in store 1.',
        'Catalog collections LEFT JOIN the store row and fall back to the default. Website-scoped attributes like `status` are stored per store view too.',
      ],
      scene: { hl: ['v1', 'v2', 'r1'], slot: 'result1' },
      code: { file: 'values query for name, store view 1 (simplified)', lang: 'sql', ...storeSql },
      learn: 3,
    },
    {
      title: 'Loading a collection',
      kind: 'Code',
      body: [
        '`addAttributeToSelect([\'name\', \'status\'])` doesn\'t join anything. The collection first selects `e.*` from the entity table, then loads values for those ids in one more query.',
        'That query has one SELECT per value table, glued together with `UNION ALL`.',
      ],
      scene: { hl: ['r1', 'r2', 'r3', 'r4'], slot: 'result0' },
      code: { file: 'second query of a product collection, store 0 (simplified)', lang: 'sql', ...loadSql },
    },
    {
      title: 'Filters become joins',
      kind: 'Code',
      body: [
        "`addAttributeToFilter()` on an EAV attribute joins its value table into the main query, twice in a store view: once for the default row and once for the store row. Two filters, four joins.",
        'Every filtered or sorted attribute adds joins against large value tables, so queries grow with each attribute involved. That is why EAV gets slow on big catalogs, and why Magento keeps derived index tables, covered in the indexers lesson.',
      ],
      scene: { hl: ['i1', 'i2', 'i3', 'i4', 'i5'], slot: 'int' },
      code: { file: 'main query: status = 1 and visibility = 4, store view 1 (simplified)', lang: 'sql', ...filterSql },
      learn: 4,
    },
    {
      title: 'Flat tables',
      kind: 'Concept',
      body: [
        'The flat catalog indexer copies values into `catalog_product_flat_<store_id>`: one row per product and a column per static, listing, sort-by, promo-rule or filterable attribute. Queries become a single-table read.',
        'It is off by default (`catalog/frontend/flat_catalog_product = 0`), only used in the storefront, and only while its indexer is valid. The cost is another index to rebuild.',
      ],
      scene: { hl: [], slot: 'flat' },
      learn: 5,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Entity** row with static columns, **attribute** rows in `eav_attribute`, **value** rows per type, per store. Collections run a main query plus a UNION ALL for values, and filters add joins.',
        'Build your own queries in the **Playground** tab\'s EAV explorer.',
      ],
      scene: { hl: [...entityRows.map((r) => r.id), ...attrRows.map((r) => r.id)], slot: 'result1' },
    },
  ],
};
