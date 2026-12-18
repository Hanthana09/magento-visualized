// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/etc/indexer.xml (catalog_product_price, view_id, class),
//     etc/mview.xml (catalog_product_price subscriptions), etc/db_schema.xml (catalog_product_index_price)
//   app/code/Magento/Catalog/Model/Product.php (afterSave adds commit callback reindex(); price reindexRow)
//   lib/internal/Magento/Framework/Indexer/AbstractProcessor.php::reindexRow (skipped when scheduled)
//   lib/internal/Magento/Framework/Mview/View/Changelog.php (<view_id>_cl, version_id, entity_id),
//     View/Subscription.php::buildStatement (AFTER triggers; INSERT IGNORE INTO changelog; update only when a
//     column changed), Mview/View.php::update (last version → current version, execute action, save version)
//   app/code/Magento/Indexer/etc/crontab.xml (group index: indexer_reindex_all_invalid and
//     indexer_update_all_views every minute, indexer_clean_all_changelogs hourly), etc/db_schema.xml
//     (indexer_state, mview_state)
//   app/code/Magento/Indexer/Model/Indexer.php::setScheduled (subscribe / unsubscribe the view)
//   app/code/Magento/Indexer/Console/Command (indexer:set-mode realtime|schedule, indexer:reindex, indexer:status)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Indexers: Update on Save compared with Update by Schedule',
  text: {
    save: { label: 'Product save', sub: 'admin, API, import' },
    tables: { label: 'EAV + price tables', sub: 'catalog_product_entity_*' },
    realtime: { label: 'Update on Save', sub: 'reindexRow() after commit' },
    trigger: { label: 'MySQL triggers', sub: 'AFTER INSERT/UPDATE/DELETE' },
    cl: { label: 'catalog_product_price_cl', sub: 'version_id · entity_id' },
    cron: { label: 'indexer_update_all_views', sub: 'cron, every minute' },
    state: { label: 'mview_state', sub: 'last version_id applied' },
    indexer: { label: 'Price indexer', sub: 'execute($ids)' },
    index: { label: 'catalog_product_index_price', sub: 'read by the storefront' },
  },
  edges: [
    ['save', 'tables'],
    ['tables', 'realtime'],
    ['realtime', 'indexer'],
    ['tables', 'trigger'],
    ['trigger', 'cl'],
    ['cl', 'cron'],
    ['cron', 'state'],
    ['cron', 'indexer'],
    ['indexer', 'index'],
  ],
  wide: {
    viewBox: '0 0 1000 410',
    groups: { schedule: { x: 222, y: 150, w: 500, h: 250, label: 'Update by Schedule (mview)' } },
    nodes: {
      save: { x: 110, y: 64, w: 190 },
      tables: { x: 345, y: 64, w: 210 },
      realtime: { x: 600, y: 64, w: 210 },
      trigger: { x: 345, y: 210, w: 210 },
      state: { x: 600, y: 210, w: 200 },
      cl: { x: 345, y: 340, w: 220 },
      cron: { x: 600, y: 340, w: 210 },
      indexer: { x: 860, y: 210, w: 200 },
      index: { x: 860, y: 340, w: 240 },
    },
  },
  narrow: {
    viewBox: '0 0 400 420',
    hideEdges: ['realtime>indexer'],
    groups: { schedule: { x: 6, y: 154, w: 388, h: 172, label: 'schedule' } },
    nodes: {
      save: { x: 104, y: 34, w: 186, h: 44 },
      tables: { x: 296, y: 34, w: 186, h: 44 },
      realtime: { x: 104, y: 110, w: 186, h: 44 },
      trigger: { x: 296, y: 200, w: 186, h: 46 },
      state: { x: 104, y: 200, w: 186, h: 46 },
      cl: { x: 296, y: 284, w: 186, h: 46 },
      cron: { x: 104, y: 284, w: 186, h: 46 },
      indexer: { x: 104, y: 384, w: 186, h: 46 },
      index: { x: 296, y: 384, w: 186, h: 46 },
    },
  },
});

export const indexers: Lesson<FlowState> = {
  id: 'indexers',
  title: 'Indexers & mview',
  summary:
    'Why Magento precomputes index tables, how Update on Save and Update by Schedule keep them fresh, and how triggers, changelog tables and cron fit together.',
  minutes: 7,
  learn: [
    'Why Magento precomputes index tables',
    'What Update on Save does',
    'How Update by Schedule records changes with triggers',
    'How cron applies the changelog',
    'Switching modes and reindexing from the CLI',
  ],
  ...flow,
  steps: [
    {
      title: 'Precompute, then read',
      kind: 'Concept',
      body: [
        "A product's final price depends on EAV values, special prices, tier prices, catalog rules, websites and customer groups. Working that out per page view would be far too slow.",
        'An **indexer** precomputes it into plain tables such as `catalog_product_index_price`, and the storefront reads those. The catch: every change must reach the index.',
      ],
      scene: { active: ['tables', 'indexer', 'index'] },
      learn: 0,
    },
    {
      title: 'Declaring an indexer',
      kind: 'Code',
      body: [
        '`indexer.xml` registers an indexer and its class. `mview.xml` lists the tables whose changes concern it, and which column holds the entity id.',
        'The class implements full, list and row reindexing; how often each is called depends on the mode.',
      ],
      scene: { active: ['indexer', 'tables'] },
      code: {
        file: 'Magento/Catalog/etc/indexer.xml and mview.xml (excerpts)',
        lang: 'xml',
        snippet: `<indexer id="catalog_product_price" view_id="catalog_product_price"
         class="Magento\\Catalog\\Model\\Indexer\\Product\\Price"/>

<view id="catalog_product_price" class="Magento\\Catalog\\Model\\Indexer\\Product\\Price" group="indexer">
    <subscriptions>
        <table name="catalog_product_entity_decimal" entity_column="entity_id" />
        <table name="catalog_product_entity_tier_price" entity_column="entity_id" />`,
        focus: [1, 4, 6],
      },
    },
    {
      title: 'Update on Save',
      kind: 'Code',
      body: [
        "In **Update on Save** (`realtime`) mode, saving a product registers a commit callback that reindexes that one product's rows right away, inside the same request.",
        "Simple and immediate, but every save pays for all the affected indexers, and imports or mass updates become slow.",
      ],
      scene: { active: ['save', 'tables', 'realtime', 'indexer', 'index'], packet: 'realtime' },
      code: {
        file: 'Magento\\Framework\\Indexer\\AbstractProcessor::reindexRow()',
        lang: 'php',
        snippet: `public function reindexRow($id, $forceReindex = false)
{
    if (!$forceReindex && $this->isIndexerScheduled()) {
        return;
    }
    $this->getIndexer()->reindexRow($id);
}`,
        focus: [3, 6],
      },
      learn: 1,
    },
    {
      title: 'Triggers',
      kind: 'Code',
      body: [
        "In **Update by Schedule** mode the save does no indexing. Instead, MySQL triggers on every subscribed table copy the changed entity id into the view's changelog.",
        'Update triggers fire only when a column actually changed, so re-saving an untouched row adds nothing.',
      ],
      scene: { active: ['save', 'tables', 'trigger', 'cl'], groups: ['schedule'], packet: 'cl', packetLabel: 'entity_id 42' },
      code: {
        file: 'trigger body built by Mview\\View\\Subscription (simplified)',
        lang: 'sql',
        snippet: `-- AFTER UPDATE ON catalog_product_entity_decimal
IF (NOT(NEW.value <=> OLD.value) OR ...) THEN
    INSERT IGNORE INTO catalog_product_price_cl (entity_id) VALUES (NEW.entity_id);
END IF;`,
        focus: [3],
      },
      learn: 2,
    },
    {
      title: 'The changelog',
      kind: 'Concept',
      body: [
        'Each view gets a `<view_id>_cl` table: an auto-increment `version_id` and the `entity_id` that changed. `mview_state` remembers, per view, the last version already applied.',
        'Everything between the two is the backlog of products still waiting to be reindexed.',
      ],
      scene: { active: ['cl', 'state'], groups: ['schedule'] },
    },
    {
      title: 'Cron applies it',
      kind: 'Code',
      body: [
        "`indexer_update_all_views` runs every minute: for each view it reads the entity ids between the stored version and the newest one, reindexes them in batches, then stores the new version.",
        'An hourly job deletes changelog rows already applied; another reindexes fully any indexer marked invalid. Without cron, scheduled indexes simply go stale.',
      ],
      scene: { active: ['cl', 'cron', 'state', 'indexer', 'index'], groups: ['schedule'], packet: 'indexer' },
      code: {
        file: 'Magento/Indexer/etc/crontab.xml (excerpt)',
        lang: 'xml',
        snippet: `<group id="index">
    <job name="indexer_reindex_all_invalid" instance="Magento\\Indexer\\Cron\\ReindexAllInvalid" method="execute">
        <schedule>* * * * *</schedule>
    </job>
    <job name="indexer_update_all_views" instance="Magento\\Indexer\\Cron\\UpdateMview" method="execute">
        <schedule>* * * * *</schedule>
    </job>`,
        focus: [5, 6],
      },
      learn: 3,
    },
    {
      title: 'Modes from the CLI',
      kind: 'Code',
      body: [
        "`indexer:set-mode schedule` creates the triggers (it subscribes the view); `realtime` removes them. `indexer:status` shows each indexer's state and backlog, and `indexer:reindex` rebuilds fully.",
        'Schedule mode keeps saves and imports fast; the price is a short delay until the next cron run picks up the changes.',
      ],
      scene: { active: ['trigger', 'realtime', 'indexer'], groups: ['schedule'] },
      code: {
        file: 'shell',
        lang: 'js',
        snippet: `bin/magento indexer:set-mode schedule catalog_product_price
bin/magento indexer:status
bin/magento indexer:reindex catalog_product_price`,
        focus: [1],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Update on Save** reindexes inside the save. **Update by Schedule** lets **triggers** fill a **changelog**, and **cron** applies it every minute using **mview_state**. Either way the storefront reads precomputed index tables.',
        'Next: caching, the other half of storefront speed.',
      ],
      scene: { active: ['save', 'tables', 'realtime', 'trigger', 'cl', 'cron', 'state', 'indexer', 'index'], groups: ['schedule'] },
    },
  ],
};
