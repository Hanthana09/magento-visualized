// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Store/etc/db_schema.xml (store_website, store_group with root_category_id, store)
//   app/code/Magento/Config/etc/db_schema.xml (core_config_data: scope, scope_id, path, value)
//   app/code/Magento/Store/Model/ScopeInterface.php (store, website, group; stores, websites, groups),
//     lib/internal/Magento/Framework/App/Config/ScopeConfigInterface.php (getValue, SCOPE_TYPE_DEFAULT = 'default')
//   app/code/Magento/Store/Model/Config/Processor/Fallback.php (website = default + website;
//     store = default + website + store, array_replace_recursive; no group level)
//   app/code/Magento/Config/etc/di.xml (systemConfigSourceAggregated: modular 10, dynamic 100, initial 1000;
//     PreProcessorComposite environmentPlaceholder), Config/Model/Placeholder/Environment.php (CONFIG__ prefix)
//   app/code/Magento/Store/Model/StoreResolver.php::getCurrentStoreId (store code in path, ___store param,
//     store cookie), app/code/Magento/Store/etc/di.xml (runMode/scopeCode from MAGE_RUN_TYPE/MAGE_RUN_CODE)
//   app/code/Magento/Customer/Model/Config/Share.php + etc/config.xml (account_share scope 1 = per website)
//   app/code/Magento/Directory/etc/adminhtml/system.xml (base currency: showInDefault, showInWebsite only)
//   app/code/Magento/Catalog/Helper/Data.php (catalog/price/scope: global or website)
//   app/code/Magento/Deploy/Console/Command/App/ApplicationDumpCommand.php (app:config:dump), Config/etc/di.xml
//     (system_env source → ConfigFilePool::APP_ENV, so sensitive and environment values go to env.php)
import type { Lesson } from '../types';
import { Table } from '../scene/primitives';
import { makeFlowScene, type FlowState } from '../scene/flow';

type ScopeState = FlowState & { rows?: string[] };

const configRows = [
  { id: 'r1', cells: ['default', '0', 'general/locale/code', 'en_US'] },
  { id: 'r2', cells: ['stores', '2', 'general/locale/code', 'fr_FR'] },
  { id: 'r3', cells: ['default', '0', 'currency/options/base', 'USD'] },
  { id: 'r4', cells: ['websites', '1', 'currency/options/base', 'EUR'] },
];

const flow = makeFlowScene<ScopeState>({
  ariaLabel: 'Websites, stores and store views, and how config values resolve',
  text: {
    global: { label: 'Default (global)', sub: 'one installation' },
    website: { label: 'Website: base', sub: 'id 1 · customers · prices' },
    group: { label: 'Store: Main Store', sub: 'root category' },
    viewEn: { label: 'View: default', sub: 'id 1 · English' },
    viewFr: { label: 'View: french', sub: 'id 2 · French' },
    result: { label: 'getValue() for view 2', sub: 'locale fr_FR · currency EUR' },
  },
  edges: [
    ['global', 'website'],
    ['website', 'group'],
    ['group', 'viewEn'],
    ['group', 'viewFr'],
    ['viewFr', 'result'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      global: { x: 165, y: 50, w: 210 },
      website: { x: 165, y: 145, w: 220 },
      group: { x: 165, y: 240, w: 220 },
      viewEn: { x: 85, y: 345, w: 160 },
      viewFr: { x: 255, y: 345, w: 160 },
      result: { x: 700, y: 345, w: 260 },
    },
  },
  narrow: {
    viewBox: '0 0 400 520',
    hideEdges: ['viewFr>result'],
    nodes: {
      global: { x: 200, y: 32, w: 200, h: 42 },
      website: { x: 200, y: 100, w: 220, h: 42 },
      group: { x: 200, y: 168, w: 220, h: 42 },
      viewEn: { x: 104, y: 238, w: 180, h: 44 },
      viewFr: { x: 296, y: 238, w: 180, h: 44 },
      result: { x: 200, y: 490, w: 260, h: 46 },
    },
  },
  extras: (state, compact) => (
    <Table
      x={compact ? 12 : 420}
      y={compact ? 284 : 20}
      title="core_config_data"
      columns={['scope', 'scope_id', 'path', 'value']}
      widths={compact ? [70, 64, 160, 82] : [100, 90, 250, 120]}
      rows={configRows.map((r) => ({ ...r, status: state.rows?.includes(r.id) ? 'active' : 'idle' }))}
    />
  ),
});

export const scopes: Lesson<ScopeState> = {
  id: 'scopes',
  title: 'Websites, Stores & Store Views',
  summary:
    'One installation, many shops: the scope hierarchy, what each level owns, how a request picks its store view, and how configuration values fall back between scopes.',
  minutes: 7,
  learn: [
    'The scope levels: default, website, store, store view',
    'What each level owns',
    'How a request picks its store view',
    'How config values fall back from store view to website to default',
    'Where config values come from, and which source wins',
  ],
  ...flow,
  refs: (s) => [...flow.refs(s), ...(s.rows ?? [])],
  nodeIds: [...flow.nodeIds, ...configRows.map((r) => r.id)],
  steps: [
    {
      title: 'One install, many shops',
      kind: 'Concept',
      body: [
        'A single Magento installation can run several brands, countries and languages. It models them as a tree: the **default** (global) scope, **websites**, **stores** (store groups) and **store views**.',
        'Almost every setting and many attribute values can differ per level, so knowing the tree is the key to most "why is it different here?" questions.',
      ],
      scene: { active: ['global', 'website', 'group', 'viewEn', 'viewFr'] },
      learn: 0,
    },
    {
      title: 'Three tables',
      kind: 'Code',
      body: [
        "The tree lives in `store_website`, `store_group` and `store` (a store view is a row in `store`). Each row has a `code`; store view codes appear in URLs and in `MAGE_RUN_CODE`.",
        'A store group links a website to a **root category**; a store view belongs to one group and one website.',
      ],
      scene: { active: ['website', 'group', 'viewEn', 'viewFr'] },
      code: {
        file: 'Magento/Store/etc/db_schema.xml (columns, simplified)',
        lang: 'xml',
        snippet: `<table name="store_website">  website_id, code, name, default_group_id, is_default
<table name="store_group">    group_id, website_id, name, root_category_id, default_store_id, code
<table name="store">          store_id, code, website_id, group_id, name, is_active`,
        focus: [2],
      },
    },
    {
      title: 'What lives where',
      kind: 'Concept',
      body: [
        'A **website** owns customer accounts (shared per website by default), the base currency, and prices when the price scope is set to website. A **store** picks the root category, so each can show a different catalog tree.',
        'A **store view** is usually a language: locale, translated product names (EAV values with its `store_id`), CMS content and theme.',
      ],
      scene: { active: ['website', 'group', 'viewFr'] },
      learn: 1,
    },
    {
      title: 'Picking the store view',
      kind: 'Flow',
      body: [
        'The web server can pass `MAGE_RUN_CODE` and `MAGE_RUN_TYPE` (website or store), usually chosen by domain. Without them Magento uses the default website.',
        'Within that set, `StoreResolver` takes a store code from the URL path (when store codes are in URLs), the `___store` parameter or the store cookie, otherwise the default store view.',
      ],
      scene: { active: ['website', 'group', 'viewFr'], packet: 'viewFr', packetLabel: '___store=french' },
      learn: 2,
    },
    {
      title: 'core_config_data',
      kind: 'Concept',
      body: [
        'Values saved in Stores > Configuration go into `core_config_data`, one row per `(scope, scope_id, path)`. `scope` is `default`, `websites` or `stores`.',
        "Here the locale is overridden for store view 2 and the base currency for website 1. Every other store view and website inherits.",
      ],
      scene: { active: ['global', 'website', 'viewFr'], rows: ['r1', 'r2', 'r3', 'r4'] },
    },
    {
      title: 'Fallback',
      kind: 'Code',
      body: [
        'For each store view Magento merges **default, then its website, then the store view**, later values winning. The store (group) level has no config of its own.',
        'So view 2 gets `fr_FR` from its own row and `EUR` from its website, while view 1 gets `en_US` from default.',
      ],
      scene: { active: ['global', 'website', 'viewFr', 'result'], rows: ['r2', 'r4'], packet: 'result' },
      code: {
        file: 'Magento\\Store\\Model\\Config\\Processor\\Fallback::prepareStoresConfig() (excerpt)',
        lang: 'php',
        snippet: `$result[$code] = array_replace_recursive($defaultConfig, $websiteConfig, $storeConfig);`,
        focus: [1],
      },
      learn: 3,
    },
    {
      title: 'Reading a value',
      kind: 'Code',
      body: [
        'Code reads config through `ScopeConfigInterface`, naming the scope it wants; without one it reads the default scope. Pass the store scope for anything a merchant can change per store view.',
        "Each field's `system.xml` entry decides at which levels the admin may set it: base currency, for example, can be set at default and website level only.",
      ],
      scene: { active: ['viewFr', 'result'], rows: ['r2'] },
      code: {
        file: 'reading config (example)',
        lang: 'php',
        snippet: `$locale = $this->scopeConfig->getValue(
    'general/locale/code',
    \\Magento\\Store\\Model\\ScopeInterface::SCOPE_STORE,
    $storeId
);`,
        focus: [3],
      },
    },
    {
      title: 'Sources and precedence',
      kind: 'Concept',
      body: [
        "Values are layered: module `config.xml` defaults, then `core_config_data`, then the `system` section of `app/etc/config.php` and `env.php`, then `CONFIG__…` environment variables such as `CONFIG__DEFAULT__GENERAL__LOCALE__CODE`.",
        '`bin/magento app:config:dump` writes database values into `config.php`, so they can be versioned and deployed with the code. Sensitive and environment-specific values go to `env.php` instead.',
      ],
      scene: { active: ['global', 'result'], rows: ['r1', 'r3'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Website** (customers, currency, prices) → **store** (root category) → **store view** (language). Config resolves **default → website → store view**, from `config.xml`, the database, `app/etc` files and environment variables, in rising priority.',
        'Next: indexers, which precompute data per store view.',
      ],
      scene: { active: ['global', 'website', 'group', 'viewEn', 'viewFr', 'result'], rows: ['r1', 'r2', 'r3', 'r4'] },
    },
  ],
};
