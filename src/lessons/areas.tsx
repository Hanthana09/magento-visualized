// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   lib/internal/Magento/Framework/App/Area.php (AREA_* constants), AreaInterface.php (PART_CONFIG/TRANSLATE/DESIGN)
//   lib/internal/Magento/Framework/App/AreaList.php::getCodeByFrontName (frontNameResolver, default area)
//   app/code/Magento/Store/etc/di.xml (frontend: frontName null, router standard, default = frontend)
//   app/code/Magento/Webapi/etc/di.xml (webapi_rest → rest, webapi_soap → soap)
//   app/code/Magento/GraphQl/etc/di.xml (graphql → graphql)
//   app/code/Magento/Backend/etc/di.xml (adminhtml: FrontNameResolver, router admin)
//   app/code/Magento/Backend/App/Area/FrontNameResolver.php (backend/frontName from env.php, admin/url/custom_path)
//   lib/internal/Magento/Framework/App/Http.php::launch (getCodeByFrontName, setAreaCode, configure, FrontControllerInterface)
//   lib/internal/Magento/Framework/App/FrontController.php::processRequest (loads PART_DESIGN, PART_TRANSLATE)
//   RouterList entries in app/code/Magento/{Robots,UrlRewrite,Store,Cms}/etc/frontend/di.xml and Backend/etc/adminhtml/di.xml
//   app/code/Magento/Backend/etc/adminhtml/routes.xml, Backend/App/Router.php (_requiredParams starts with areaFrontName)
//   app/code/Magento/Customer/etc, etc/frontend, etc/adminhtml, etc/webapi_rest listings
//   app/code/Magento/Cron/Console/Command/CronCommand.php (cron:run creates and launches App\Cron)
//   lib/internal/Magento/Framework/App/Cron.php::launch, app/code/Magento/Cron/etc/crontab/events.xml (default event)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';
import { Table } from '../scene/primitives';

type AreaScene = FlowState & {
  /** Show the table of Magento_Customer's per-area config files. */
  files?: boolean;
};

const fileRows: { id: string; area?: string; cells: string[] }[] = [
  { id: 'etc', cells: ['etc/', 'di · events · webapi · acl …'] },
  { id: 'frontend', area: 'frontend', cells: ['etc/frontend/', 'di · routes · events · sections'] },
  { id: 'adminhtml', area: 'adminhtml', cells: ['etc/adminhtml/', 'di · routes · menu · system'] },
  { id: 'webapi', area: 'webapiRest', cells: ['etc/webapi_rest/', 'di'] },
];

const flow = makeFlowScene<AreaScene>({
  ariaLabel: 'How Magento picks an area from the URL front name',
  text: {
    urlFront: { label: '/customer/…', sub: 'front name: customer' },
    urlAdmin: { label: '/admin/…', sub: 'backend front name' },
    urlRest: { label: '/rest/V1/…', sub: 'front name: rest' },
    urlGql: { label: '/graphql', sub: 'front name: graphql' },
    arealist: { label: 'AreaList', sub: 'getCodeByFrontName()' },
    frontend: { label: 'frontend', sub: 'the default area' },
    adminhtml: { label: 'adminhtml', sub: 'via FrontNameResolver' },
    webapiRest: { label: 'webapi_rest', sub: 'REST API' },
    graphql: { label: 'graphql', sub: 'GraphQL API' },
    crontab: { label: 'crontab', sub: 'no front name' },
    cronapp: { label: 'App\\Cron', sub: 'cron:run → launch()' },
  },
  optional: ['cronapp'],
  edges: [
    ['urlFront', 'arealist'],
    ['urlAdmin', 'arealist'],
    ['urlRest', 'arealist'],
    ['urlGql', 'arealist'],
    ['arealist', 'frontend'],
    ['arealist', 'adminhtml'],
    ['arealist', 'webapiRest'],
    ['arealist', 'graphql'],
    ['cronapp', 'crontab'],
  ],
  wide: {
    viewBox: '0 0 1000 450',
    nodes: {
      urlFront: { x: 140, y: 60, w: 230 },
      urlAdmin: { x: 140, y: 150, w: 230 },
      urlRest: { x: 140, y: 240, w: 230 },
      urlGql: { x: 140, y: 330, w: 230 },
      arealist: { x: 450, y: 150, w: 200 },
      frontend: { x: 800, y: 50, w: 190, h: 50 },
      adminhtml: { x: 800, y: 130, w: 190, h: 50 },
      webapiRest: { x: 800, y: 210, w: 190, h: 50 },
      graphql: { x: 800, y: 290, w: 190, h: 50 },
      crontab: { x: 800, y: 400, w: 190, h: 50 },
      cronapp: { x: 450, y: 400, w: 200, h: 50 },
    },
  },
  narrow: {
    viewBox: '0 0 400 630',
    hideEdges: ['arealist>frontend', 'arealist>adminhtml', 'arealist>webapiRest', 'arealist>graphql'],
    nodes: {
      urlFront: { x: 100, y: 34, w: 184, h: 44 },
      urlAdmin: { x: 100, y: 92, w: 184, h: 44 },
      urlRest: { x: 100, y: 150, w: 184, h: 44 },
      urlGql: { x: 100, y: 208, w: 184, h: 44 },
      arealist: { x: 300, y: 120, w: 176, h: 50 },
      frontend: { x: 100, y: 290, w: 184, h: 46 },
      adminhtml: { x: 300, y: 290, w: 184, h: 46 },
      webapiRest: { x: 100, y: 350, w: 184, h: 46 },
      graphql: { x: 300, y: 350, w: 184, h: 46 },
      crontab: { x: 100, y: 430, w: 184, h: 46 },
      cronapp: { x: 300, y: 430, w: 184, h: 46 },
    },
  },
  extras: (state, compact) =>
    state.files ? (
      <Table
        x={compact ? 12 : 290}
        y={compact ? 470 : 228}
        title="Magento_Customer/etc"
        columns={['folder', 'files (.xml)']}
        widths={compact ? [128, 248] : [128, 236]}
        rows={fileRows.map((r) => ({
          id: r.id,
          cells: r.cells,
          status: r.area && state.active.includes(r.area) ? 'active' : 'idle',
        }))}
      />
    ) : null,
});

const httpAreas = ['frontend', 'adminhtml', 'webapiRest', 'graphql'];
const urls = ['urlFront', 'urlAdmin', 'urlRest', 'urlGql'];

export const areas: Lesson<AreaScene> = {
  id: 'areas',
  title: 'Areas & Routing',
  summary:
    'How one codebase serves the storefront, admin, APIs and cron: areas, front names, per-area config and per-area routers.',
  minutes: 7,
  learn: [
    'What an area is and which areas core defines',
    'How Http::launch() picks the area from the URL',
    'Which config is global and which is per area',
    'How routers and routes.xml differ per area',
    'How cron runs in an area without a URL',
  ],
  ...flow,
  steps: [
    {
      title: 'One codebase, several areas',
      kind: 'Concept',
      body: [
        'An **area** is a named slice of configuration: which DI preferences, routes, layouts, events and translations apply. The same interface can resolve to a different class in each area.',
        'Core defines `frontend`, `adminhtml`, `webapi_rest`, `webapi_soap`, `graphql` and `crontab`. Config in `global` applies to all of them.',
      ],
      scene: { active: [...httpAreas, 'crontab'] },
      learn: 0,
    },
    {
      title: 'Front names',
      kind: 'Code',
      body: [
        'Each HTTP area registers a **front name** in the `areas` argument of `AreaList`: `rest` for `webapi_rest`, `soap` for `webapi_soap`, `graphql` for `graphql`. `adminhtml` asks a resolver, which reads `backend/frontName` from `app/etc/env.php` unless a custom admin path is configured.',
        '`frontend` has no front name. `Magento_Store` makes it the default area.',
      ],
      scene: { active: [...urls, 'arealist'] },
      code: {
        file: 'Magento/Webapi/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<type name="Magento\\Framework\\App\\AreaList">
    <arguments>
        <argument name="areas" xsi:type="array">
            <item name="webapi_rest" xsi:type="array">
                <item name="frontName" xsi:type="string">rest</item>
            </item>
        </argument>
    </arguments>
</type>`,
        focus: [4, 5],
      },
    },
    {
      title: 'Http::launch() picks one',
      kind: 'Code',
      body: [
        'The first path segment goes to `AreaList::getCodeByFrontName()`. A segment no area claims, `customer` here, falls through to the default: `frontend`.',
        'The code is stored in `App\\State`, and the area\'s DI config is merged into the ObjectManager **before** the front controller is created. That is how an area can swap the front controller itself.',
      ],
      scene: {
        active: ['urlFront', 'arealist', 'frontend'],
        packet: 'arealist',
        packetLabel: 'customer',
        match: 'frontend',
        miss: ['adminhtml', 'webapiRest', 'graphql'],
      },
      code: {
        file: 'Http::launch() (simplified)',
        lang: 'php',
        snippet: `$areaCode = $this->_areaList->getCodeByFrontName($this->_request->getFrontName());
$this->_state->setAreaCode($areaCode);
$this->_objectManager->configure($this->_configLoader->load($areaCode));
$frontController = $this->_objectManager->get(FrontControllerInterface::class);`,
        focus: [1, 2, 3],
      },
      learn: 1,
    },
    {
      title: 'Global and per-area files',
      kind: 'Flow',
      body: [
        'Files in a module\'s `etc/` apply to every area. Files in `etc/<area>/` are merged on top for that area only. `Magento_Customer` uses both.',
        'REST and GraphQL use this to replace the front controller: `etc/webapi_rest/di.xml` and `etc/graphql/di.xml` in their modules set a different preference for `FrontControllerInterface`.',
      ],
      scene: { active: ['frontend', 'adminhtml', 'webapiRest'], files: true },
      learn: 2,
    },
    {
      title: 'Design and translations come later',
      kind: 'Code',
      body: [
        'An area has three parts: `config`, `translate` and `design`. `launch()` only loads the config part.',
        'The front controller loads the design (theme) and translations on the first validated request, just before the action runs.',
      ],
      scene: { active: ['frontend'], match: 'frontend', files: true },
      code: {
        file: 'FrontController::processRequest() (excerpt)',
        lang: 'php',
        snippet: `$area = $this->areaList->getArea($this->appState->getAreaCode());
$area->load(Area::PART_DESIGN);
$area->load(Area::PART_TRANSLATE);`,
        focus: [2, 3],
      },
    },
    {
      title: 'Routers per area',
      kind: 'Code',
      body: [
        'Router lists are per area too. `frontend` tries `robots` (10), `urlrewrite` (20), `standard` (30), `cms` (60) and `default` (100); `adminhtml` only has `admin` (10) and `default` (100).',
        '`routes.xml` is per area as well. The admin router expects the admin front name first, then the route front name, so `/admin/...` URLs map to routes declared under `<router id="admin">`.',
      ],
      scene: {
        active: ['urlAdmin', 'arealist', 'adminhtml'],
        packet: 'arealist',
        packetLabel: 'admin',
        match: 'adminhtml',
      },
      code: {
        file: 'Magento/Backend/etc/adminhtml/routes.xml (excerpt)',
        lang: 'xml',
        snippet: `<router id="admin">
    <route id="adminhtml" frontName="admin">
        <module name="Magento_Backend" />
    </route>
</router>`,
        focus: [1, 2],
      },
      learn: 3,
    },
    {
      title: 'Areas without a URL',
      kind: 'Code',
      body: [
        '`crontab` has no front name. `bin/magento cron:run` creates `Magento\\Framework\\App\\Cron`, which sets the area itself, loads its DI config and dispatches the `default` event.',
        '`Magento_Cron` observes `default` in `etc/crontab/events.xml` and runs the scheduled jobs. Same pattern as `Http::launch()`; only the source of the area code differs.',
      ],
      scene: { active: ['cronapp', 'crontab'], show: ['cronapp'], match: 'crontab' },
      code: {
        file: 'Magento\\Framework\\App\\Cron::launch() (simplified)',
        lang: 'php',
        snippet: `$this->_state->setAreaCode(Area::AREA_CRONTAB);
$configLoader = $this->objectManager->get(ConfigLoaderInterface::class);
$this->objectManager->configure($configLoader->load(Area::AREA_CRONTAB));
// ...
$eventManager->dispatch('default');`,
        focus: [1, 3, 5],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Front name → AreaList → area code → area DI config → front controller.** Areas without a URL, like `crontab`, set the code themselves.',
        'Global `etc/` files apply everywhere; `etc/<area>/` files, routers and `routes.xml` apply per area. Next: what REST and GraphQL do with their own areas.',
      ],
      scene: { active: [...urls, 'arealist', ...httpAreas, 'cronapp', 'crontab'], show: ['cronapp'] },
    },
  ],
};
