/**
 * Reference data: glossary terms and the cheat sheet. Definitions restate what the
 * linked lessons teach (and were verified there). `match` lists the exact inline
 * `code` or **bold** strings in lesson text that link to the term (case-insensitive).
 * `npm run validate` checks lesson ids, steps and unique slugs and matches.
 */
export type GlossaryTerm = {
  slug: string;
  term: string;
  def: string;
  lesson: string;
  step: number;
  match: string[];
};

export const glossary: GlossaryTerm[] = [
  { slug: 'area', term: 'Area', def: 'A named slice of configuration (frontend, adminhtml, webapi_rest, webapi_soap, graphql, crontab) with its own DI config, routes, layouts and events.', lesson: 'areas', step: 1, match: ['area', 'areas'] },
  { slug: 'front-controller', term: 'Front controller', def: 'The object Http::launch() asks to dispatch the request; it runs the router list. API areas swap in their own.', lesson: 'request-lifecycle', step: 4, match: ['FrontController', 'FrontControllerInterface'] },
  { slug: 'router', term: 'Router', def: 'An object that tries to match a request to an action. Routers run in sortOrder and the first match wins.', lesson: 'request-lifecycle', step: 5, match: ['router list'] },
  { slug: 'registration-php', term: 'registration.php', def: 'The file that registers a module, theme, language pack or library with ComponentRegistrar.', lesson: 'module-anatomy', step: 2, match: ['registration.php'] },
  { slug: 'module-xml', term: 'module.xml', def: 'Declares a module\'s name and the modules it must load after (<sequence>).', lesson: 'module-anatomy', step: 3, match: ['etc/module.xml'] },
  { slug: 'config-php', term: 'app/etc/config.php', def: 'The sorted list of modules with their enabled flag (1 or 0), written by setup:upgrade, plus shareable config.', lesson: 'module-anatomy', step: 6, match: ['app/etc/config.php', 'config.php'] },
  { slug: 'env-php', term: 'app/etc/env.php', def: 'Environment-specific settings: database, admin front name, cache and queue connections, consumer runner options.', lesson: 'scopes', step: 8, match: ['env.php', 'app/etc/env.php'] },
  { slug: 'object-manager', term: 'ObjectManager', def: 'Magento\'s DI container: resolves preferences and constructor arguments and builds shared (get) or new (create) objects.', lesson: 'object-manager', step: 1, match: ['ObjectManager'] },
  { slug: 'di-xml', term: 'di.xml', def: 'DI configuration: preferences, constructor arguments, virtual types and plugins; global in etc/, per area in etc/<area>/.', lesson: 'preferences-virtual-types', step: 1, match: ['di.xml', 'etc/di.xml'] },
  { slug: 'preference', term: 'Preference', def: 'A di.xml rule that maps a requested type to the class to build. One per type; the last merged wins.', lesson: 'preferences-virtual-types', step: 2, match: ['preference', '<preference>'] },
  { slug: 'virtual-type', term: 'Virtual type', def: 'A name for a real class built with specific constructor arguments; no PHP file exists for it.', lesson: 'preferences-virtual-types', step: 6, match: ['virtualType', '<virtualType>'] },
  { slug: 'factory', term: 'Factory', def: 'A generated class whose create() builds a new instance of a type, with optional data.', lesson: 'factories-proxies', step: 2, match: ['factory'] },
  { slug: 'proxy', term: 'Proxy', def: 'A generated subclass that builds the real object only on the first method call; switched on per argument in di.xml.', lesson: 'factories-proxies', step: 4, match: ['proxy'] },
  { slug: 'interceptor', term: 'Interceptor', def: 'A generated subclass that runs the plugin chain around each public method of a type that has plugins.', lesson: 'plugins', step: 3, match: ['Interceptor'] },
  { slug: 'generated', term: 'generated/', def: 'Folder for generated classes (generated/code) and compiled DI config (generated/metadata), filled by setup:di:compile or on first use.', lesson: 'factories-proxies', step: 7, match: ['generated/', 'generated/code/'] },
  { slug: 'plugin', term: 'Plugin', def: 'A class whose before, around or after methods change the arguments, wrap the call or change the result of a public method.', lesson: 'plugins', step: 1, match: ['plugin', 'plugins'] },
  { slug: 'observer', term: 'Observer', def: 'A class declared in events.xml whose execute() runs synchronously when an event is dispatched. Its return value is ignored.', lesson: 'events-observers', step: 6, match: ['observer'] },
  { slug: 'event', term: 'Event', def: 'A named notification dispatched with data through the event manager; any module can observe it.', lesson: 'events-observers', step: 2, match: ['dispatch()', 'events.xml'] },
  { slug: 'service-contract', term: 'Service contract', def: 'The @api interfaces in a module\'s Api/ and Api/Data/ folders that other modules and the Web API depend on.', lesson: 'service-contracts', step: 1, match: ['service contract'] },
  { slug: 'repository', term: 'Repository', def: 'The front door for one entity: getById, getList, save, delete. Hides models, resource models and SQL.', lesson: 'service-contracts', step: 4, match: ['repository'] },
  { slug: 'search-criteria', term: 'SearchCriteria', def: 'A description of a query: filter groups (AND between groups, OR inside one), sort orders and a page.', lesson: 'service-contracts', step: 6, match: ['SearchCriteria'] },
  { slug: 'resource-model', term: 'Resource model', def: 'The class that maps a model to its table and performs load, save and delete; save and delete run inside a transaction.', lesson: 'resource-models', step: 3, match: ['resource model'] },
  { slug: 'collection', term: 'Collection', def: 'A lazy SELECT over many rows that yields models; the query runs on first use.', lesson: 'resource-models', step: 6, match: ['collection'] },
  { slug: 'db-schema', term: 'db_schema.xml', def: 'Declares the desired state of a module\'s tables; setup:upgrade diffs and applies it.', lesson: 'declarative-schema', step: 1, match: ['db_schema.xml', 'etc/db_schema.xml'] },
  { slug: 'patch', term: 'Data and schema patch', def: 'A class in Setup/Patch/ whose apply() runs once; its name is recorded in patch_list.', lesson: 'declarative-schema', step: 6, match: ['data patch', 'schema patch', 'patch_list'] },
  { slug: 'eav', term: 'EAV', def: 'Entity-attribute-value storage: attributes as rows in eav_attribute, values in per-type tables keyed by attribute, store and entity.', lesson: 'eav', step: 1, match: ['EAV'] },
  { slug: 'backend-type', term: 'backend_type', def: 'An attribute\'s storage type (static, varchar, int, decimal, text, datetime), which picks its value table.', lesson: 'eav', step: 3, match: ['backend_type'] },
  { slug: 'layout-handle', term: 'Layout handle', def: 'A name for a set of layout instructions, such as default or catalog_product_view; files are named after handles.', lesson: 'layout-xml', step: 2, match: ['handle', 'handles'] },
  { slug: 'container', term: 'Container', def: 'A layout element with no PHP class that renders its children, optionally wrapped in an HTML tag.', lesson: 'layout-xml', step: 5, match: ['container'] },
  { slug: 'block', term: 'Block', def: 'A PHP object in the layout, usually a Template block that renders a .phtml file.', lesson: 'layout-xml', step: 5, match: ['block'] },
  { slug: 'x-magento-init', term: 'x-magento-init', def: 'A script block that maps selectors to JS components and config; mage/apply requires and runs them.', lesson: 'requirejs', step: 2, match: ['x-magento-init', 'data-mage-init'] },
  { slug: 'requirejs-config', term: 'requirejs-config.js', def: 'Per-module RequireJS config (paths, map, mixins) merged into one file per area, theme and locale.', lesson: 'requirejs', step: 5, match: ['requirejs-config.js'] },
  { slug: 'mixin', term: 'Mixin', def: 'A JS module that receives another module\'s export and returns a modified one, declared in config.mixins.', lesson: 'requirejs', step: 6, match: ['mixins'] },
  { slug: 'ui-component', term: 'UI component', def: 'A JS object configured by JSON from the server (ui_component XML or jsLayout) and rendered with a Knockout template.', lesson: 'ui-components', step: 1, match: ['UI component'] },
  { slug: 'ui-registry', term: 'uiRegistry', def: 'The registry where core/app registers every UI component by name so others can find them.', lesson: 'ui-components', step: 5, match: ['uiRegistry'] },
  { slug: 'theme-fallback', term: 'Theme fallback', def: 'The search order for view files: current theme, parent themes, then the module\'s view files. Layout XML is merged instead.', lesson: 'themes-hyva', step: 3, match: ['parent themes'] },
  { slug: 'scope', term: 'Scope', def: 'A level config can be set at: default, website or store view. Values fall back store view → website → default.', lesson: 'scopes', step: 6, match: [] },
  { slug: 'store-view', term: 'Store view', def: 'The most specific scope, usually a language: locale, translated values, theme.', lesson: 'scopes', step: 3, match: ['store view', 'store views'] },
  { slug: 'core-config-data', term: 'core_config_data', def: 'The table of admin-saved config values, one row per scope, scope_id and path.', lesson: 'scopes', step: 5, match: ['core_config_data'] },
  { slug: 'indexer', term: 'Indexer', def: 'Code that precomputes data such as prices into index tables, run on save or by schedule.', lesson: 'indexers', step: 1, match: ['indexer'] },
  { slug: 'mview', term: 'mview and changelog', def: 'Update by Schedule: triggers write changed ids to <view_id>_cl tables, and cron applies them using mview_state.', lesson: 'indexers', step: 5, match: ['changelog', 'mview_state', 'Update by Schedule'] },
  { slug: 'cache-tag', term: 'Cache tag', def: 'A label such as cat_p_42 stored with cache entries and pages so a save can clean exactly what it touched.', lesson: 'caching', step: 3, match: ['X-Magento-Tags'] },
  { slug: 'full-page-cache', term: 'Full page cache', def: 'Whole HTML pages cached by Varnish or the built-in cache; personal data comes from customer-data sections.', lesson: 'caching', step: 4, match: ['full page cache'] },
  { slug: 'esi', term: 'ESI', def: 'Edge Side Includes: with Varnish, a block with a ttl is fetched separately and cached with its own lifetime.', lesson: 'caching', step: 7, match: ['ESI'] },
  { slug: 'customer-data', term: 'customer-data sections', def: 'Private, per-customer JSON (cart, customer…) loaded by JavaScript from customer/section/load and kept in local storage.', lesson: 'caching', step: 6, match: ['customer-data', 'customer-data sections'] },
  { slug: 'message-queue', term: 'Message queue', def: 'Topics, publishers, queues (MySQL or RabbitMQ) and consumers for work done outside the request.', lesson: 'queues-cron', step: 3, match: ['topic', 'consumer', 'queue'] },
  { slug: 'cron-schedule', term: 'cron_schedule', def: 'The table of planned job runs, with status pending, running, success, missed or error.', lesson: 'queues-cron', step: 6, match: ['cron_schedule'] },
  { slug: 'acl', term: 'ACL resource', def: 'A permission declared in acl.xml; controllers name theirs in ADMIN_RESOURCE and roles grant them.', lesson: 'acl-admin', step: 5, match: ['acl.xml', 'ADMIN_RESOURCE'] },
  { slug: 'quote', term: 'Quote', def: 'The editable cart: items, addresses, shipping and payment, recalculated on every change.', lesson: 'quote-to-order', step: 2, match: ['quote'] },
  { slug: 'order-state', term: 'Order state and status', def: 'State is a fixed workflow code (new, processing, complete…); status is a merchant-editable label assigned to a state.', lesson: 'quote-to-order', step: 5, match: ['state handler'] },
  { slug: 'totals-collector', term: 'Totals collector', def: 'A class in sales.xml that records one total (subtotal, discount, shipping, tax) on the quote address, in sort_order.', lesson: 'totals-collectors', step: 2, match: ['totals collectors', 'collectors'] },
  { slug: 'carrier', term: 'Carrier', def: 'A shipping class under carriers/<code> whose collectRates() returns priced methods for a rate request.', lesson: 'payment-shipping', step: 3, match: ['carrier', 'carriers'] },
  { slug: 'gateway-command', term: 'Gateway command', def: 'The payment pipeline: request builder → transfer factory → client → validator → handler.', lesson: 'payment-shipping', step: 6, match: ['gateway', 'gateway commands'] },
];

type CheatRow = { name: string; what: string; lesson: string };
export const cheatSheet: { group: string; rows: CheatRow[] }[] = [
  {
    group: 'Module XML files (etc/)',
    rows: [
      { name: 'module.xml', what: 'Module name and <sequence>', lesson: 'module-anatomy' },
      { name: 'di.xml', what: 'Preferences, arguments, virtual types, plugins', lesson: 'preferences-virtual-types' },
      { name: 'events.xml', what: 'Observers for events', lesson: 'events-observers' },
      { name: '<area>/routes.xml', what: 'Front names for a router', lesson: 'areas' },
      { name: 'webapi.xml', what: 'REST routes to service methods, with ACL', lesson: 'webapi-graphql' },
      { name: 'schema.graphqls', what: 'GraphQL types and @resolver classes', lesson: 'webapi-graphql' },
      { name: 'db_schema.xml', what: 'Declared tables, columns, indexes', lesson: 'declarative-schema' },
      { name: 'config.xml / adminhtml/system.xml', what: 'Config defaults / admin config fields and scopes', lesson: 'scopes' },
      { name: 'indexer.xml / mview.xml', what: 'Indexers / tables they subscribe to', lesson: 'indexers' },
      { name: 'cache.xml', what: 'Cache types', lesson: 'caching' },
      { name: 'communication.xml, queue_*.xml', what: 'Topics, publishers, topology, consumers', lesson: 'queues-cron' },
      { name: 'crontab.xml', what: 'Cron jobs per group', lesson: 'queues-cron' },
      { name: 'acl.xml / adminhtml/menu.xml', what: 'ACL resources / admin menu', lesson: 'acl-admin' },
      { name: 'sales.xml', what: 'Totals collectors per section', lesson: 'totals-collectors' },
      { name: 'frontend/sections.xml', what: 'Which actions invalidate customer-data sections', lesson: 'life-of-add-to-cart' },
    ],
  },
  {
    group: 'View files (view/<area>/)',
    rows: [
      { name: 'layout/<handle>.xml', what: 'Layout instructions for a handle', lesson: 'layout-xml' },
      { name: 'templates/*.phtml', what: 'Block templates', lesson: 'layout-xml' },
      { name: 'ui_component/<name>.xml', what: 'Admin grids and forms', lesson: 'ui-components' },
      { name: 'requirejs-config.js', what: 'JS paths, maps and mixins', lesson: 'requirejs' },
      { name: 'web/js, web/template', what: 'JS modules and Knockout templates', lesson: 'requirejs' },
    ],
  },
  {
    group: 'Key classes',
    rows: [
      { name: 'Magento\\Framework\\App\\Http', what: 'launch(): area, front controller, response', lesson: 'request-lifecycle' },
      { name: 'Magento\\Framework\\ObjectManager\\ObjectManager', what: 'get() and create()', lesson: 'object-manager' },
      { name: 'Magento\\Framework\\App\\Config\\ScopeConfigInterface', what: 'getValue($path, $scope, $code)', lesson: 'scopes' },
      { name: 'Magento\\Framework\\Model\\ResourceModel\\Db\\AbstractDb', what: 'Base resource model', lesson: 'resource-models' },
      { name: 'Magento\\Quote\\Model\\QuoteManagement', what: 'placeOrder() and submit()', lesson: 'quote-to-order' },
      { name: 'Magento\\Quote\\Model\\Quote\\TotalsCollector', what: 'Runs the totals collectors', lesson: 'totals-collectors' },
      { name: 'Magento\\Shipping\\Model\\Shipping', what: 'collectRates() over carriers', lesson: 'payment-shipping' },
      { name: 'Magento\\Payment\\Gateway\\Command\\GatewayCommand', what: 'Builder → client → handler', lesson: 'payment-shipping' },
    ],
  },
  {
    group: 'bin/magento',
    rows: [
      { name: 'setup:upgrade', what: 'Module list, schema, patches', lesson: 'cli-lifecycle' },
      { name: 'setup:di:compile', what: 'Fill generated/', lesson: 'cli-lifecycle' },
      { name: 'setup:static-content:deploy', what: 'Fill pub/static/', lesson: 'cli-lifecycle' },
      { name: 'deploy:mode:set', what: 'developer, default or production', lesson: 'cli-lifecycle' },
      { name: 'indexer:set-mode / indexer:reindex', what: 'realtime or schedule / full rebuild', lesson: 'indexers' },
      { name: 'cache:clean / cache:flush', what: 'Clean types / empty storage', lesson: 'caching' },
      { name: 'cron:run / cron:install', what: 'Run due jobs / add the crontab line', lesson: 'queues-cron' },
      { name: 'queue:consumers:start', what: 'Run a consumer', lesson: 'queues-cron' },
      { name: 'app:config:dump', what: 'Write DB config to config.php (sensitive and environment values to env.php)', lesson: 'scopes' },
    ],
  },
];
