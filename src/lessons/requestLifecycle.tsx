// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   pub/index.php, pub/ listing (index.php, static.php, get.php, cron.php, health_check.php), app/bootstrap.php
//   lib/internal/Magento/Framework/App/Bootstrap.php (__construct creates the ObjectManager; createApplication;
//     run: initErrorHandler, assertMaintenance, assertInstalled, launch, sendResponse)
//   lib/internal/Magento/Framework/App/Http.php::launch (area by front name, area DI config, dispatch, renderResult,
//     controller_front_send_response_before)
//   lib/internal/Magento/Framework/App/FrontController.php::dispatch, processRequest, getActionResponse
//   RouterList sortOrder: Robots 10, UrlRewrite 20, Store "standard" (Router\Base) 30, Cms 60, Store "default" 100
//     (app/code/Magento/*/etc/frontend/di.xml)
//   app/code/Magento/PageCache/etc/frontend/di.xml + Model/App/FrontController/BuiltinPlugin.php::aroundDispatch
//   app/code/Magento/UrlRewrite/Controller/Router.php::match (setPathInfo to target, returns Forward)
//   app/code/Magento/Customer/etc/frontend/routes.xml (customer → Magento_Customer), Controller/Account/Login.php
//   Area front names: Store, Backend, Webapi, GraphQl etc/di.xml (AreaList)
import type { Lesson, SceneProps } from '../types';
import {
  ArrowDefs,
  Callout,
  Edge,
  Group,
  Packet,
  SceneNode,
  type NodeDef,
  type NodeStatus,
} from '../scene/primitives';

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export type RequestScene = {
  /** Nodes highlighted at this step. */
  active: string[];
  /** Node the request "packet" sits on. */
  packet: string;
  /** Optional nodes that only appear at some steps (router sub-list). */
  show?: string[];
  /** Router that matched (step 6). */
  match?: string;
  /** Routers that were tried and skipped. */
  miss?: string[];
  packetLabel?: string;
  /** Show the note about the full page cache plugin. */
  fpcNote?: boolean;
};

const nodeText: Record<string, { label: string; sub: string }> = {
  browser: { label: 'Browser', sub: 'GET /customer/account/login' },
  web: { label: 'Web server', sub: 'nginx → php-fpm' },
  index: { label: 'pub/index.php', sub: 'entry point' },
  boot: { label: 'Bootstrap', sub: 'create() · run()' },
  http: { label: 'App\\Http', sub: 'launch()' },
  front: { label: 'FrontController', sub: 'dispatch()' },
  routers: { label: 'Router list', sub: 'sorted by sortOrder' },
  action: { label: 'Action', sub: 'execute()' },
  result: { label: 'Result object', sub: 'Page · Json · Redirect' },
  response: { label: 'Response', sub: 'sendResponse()' },
  robots: { label: 'robots', sub: 'sortOrder 10' },
  urlrewrite: { label: 'urlrewrite', sub: 'sortOrder 20' },
  standard: { label: 'standard', sub: 'sortOrder 30' },
  cms: { label: 'cms', sub: 'sortOrder 60' },
  default: { label: 'default', sub: 'sortOrder 100' },
};

const chain = ['browser', 'web', 'index', 'boot', 'http', 'front', 'routers', 'action', 'result', 'response'];
const allRouters = ['robots', 'urlrewrite', 'standard', 'cms', 'default'];

type Layout = {
  viewBox: string;
  main: NodeDef[];
  routers: NodeDef[];
  /** Box drawn around the router sub-list (compact only; desktop uses edges). */
  routerGroup?: { x: number; y: number; w: number; h: number };
  note: { x: number; y: number };
  /** Full page cache note; `to` is left out where a leader line would cross nodes. */
  fpc: { x: number; y: number; w: number; to?: { x: number; y: number } };
};

const place = (id: string, x: number, y: number, w?: number, h?: number): NodeDef => ({
  id,
  ...nodeText[id],
  x,
  y,
  w,
  h,
});

/** Wide screens: two rows, a U-turn from top-left to bottom-left. */
const wide: Layout = {
  viewBox: '0 0 1000 450',
  main: [
    ...chain.slice(0, 5).map((id, i) => place(id, 100 + i * 200, 70)),
    ...chain.slice(5).map((id, i) => place(id, 900 - i * 200, 210)),
  ],
  routers: allRouters.map((id, i) => place(id, 140 + i * 180, 370, 128, 52)),
  note: { x: 500, y: 425 },
  fpc: { x: 700, y: 290, w: 250, to: { x: 900, y: 241 } },
};

/** Narrow screens: a two-column snake, router list boxed underneath. */
const L = 105;
const R = 295;
const snake: [string, number][] = [
  ['browser', L], ['web', R],
  ['index', R], ['boot', L],
  ['http', L], ['front', R],
  ['routers', R], ['action', L],
  ['result', L], ['response', R],
];
const narrow: Layout = {
  viewBox: '0 0 400 610',
  // 88 units per row leaves room for the packet label between rows.
  main: snake.map(([id, x], i) => place(id, x, 40 + Math.floor(i / 2) * 88, 170, 52)),
  routers: [
    place('robots', 72, 488, 116, 46),
    place('urlrewrite', 200, 488, 116, 46),
    place('standard', 328, 488, 116, 46),
    place('cms', 136, 544, 116, 46),
    place('default', 264, 544, 116, 46),
  ],
  routerGroup: { x: 6, y: 440, w: 388, h: 134 },
  note: { x: 200, y: 597 },
  fpc: { x: 75, y: 460, w: 250 },
};

function RequestSceneView({ state, compact }: SceneProps<RequestScene>) {
  const layout = compact ? narrow : wide;
  const byId: Record<string, NodeDef> = Object.fromEntries(
    [...layout.main, ...layout.routers].map((n) => [n.id, n]),
  );
  const status = (id: string): NodeStatus => {
    if (state.match === id) return 'match';
    if (state.miss?.includes(id)) return 'miss';
    return state.active.includes(id) ? 'active' : 'idle';
  };
  const visibleRouters = layout.routers.filter((n) => state.show?.includes(n.id));
  const g = layout.routerGroup;

  return (
    <svg viewBox={layout.viewBox} className="scene" role="img" aria-label="Magento request lifecycle diagram">
      <ArrowDefs />

      {g && visibleRouters.length > 0 && (
        <Group {...g} label="routers, in sortOrder" active={state.active.includes('routers')} />
      )}

      {/* main chain edges */}
      {chain.slice(0, -1).map((id, i) => {
        const next = chain[i + 1];
        const on = state.active.includes(id) && state.active.includes(next);
        return <Edge key={id + next} from={byId[id]} to={byId[next]} active={on} />;
      })}

      {/* router fan-out (wide layout only; the compact layout boxes them instead) */}
      {!g &&
        visibleRouters.map((r) => (
          <Edge key={'e-' + r.id} from={byId.routers} to={r} active={state.match === r.id} />
        ))}

      {layout.main.map((n) => (
        <SceneNode key={n.id} node={n} status={status(n.id)} />
      ))}
      {visibleRouters.map((n) => (
        <SceneNode key={n.id} node={n} status={status(n.id)} />
      ))}

      {state.match === 'standard' && (
        <text x={layout.note.x} y={layout.note.y} textAnchor="middle" className="scene-note">
          customer → Magento_Customer · Account · Login
        </text>
      )}

      {state.fpcNote && (
        <Callout
          {...layout.fpc}
          text={['Full page cache plugin wraps dispatch():', 'on a hit it returns the cached page', 'and no router runs.']}
        />
      )}

      <Packet at={byId[state.packet]} label={state.packetLabel} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Lesson content                                                      */
/* ------------------------------------------------------------------ */

export const requestLifecycle: Lesson<RequestScene> = {
  id: 'request-lifecycle',
  title: 'From index.php to Response',
  summary:
    'Follow one storefront request through Magento 2: entry point, bootstrap, area, front controller, router chain, action and result.',
  minutes: 8,
  learn: [
    'The path from pub/index.php to a controller',
    'What Bootstrap and the Application class do',
    'What an area is and why it matters',
    'Where plugins and full page cache can hook in',
    'How the router chain picks an action',
    'Why actions return result objects',
  ],
  Scene: RequestSceneView,
  nodeIds: [...chain, ...allRouters],
  refs: (s) => [...s.active, s.packet, ...(s.show ?? []), ...(s.match ? [s.match] : []), ...(s.miss ?? [])],
  steps: [
    {
      title: 'A request arrives',
      kind: 'Flow',
      body: [
        'A shopper opens `/customer/account/login`. The web server (nginx or Apache) hands the request to PHP-FPM.',
        'In a production layout `pub/` is the document root and **`pub/index.php`** handles every storefront, admin, REST and GraphQL request. The few other scripts there (`static.php`, `get.php`, `cron.php`, `health_check.php`) serve static files, media, cron and health checks.',
      ],
      stat: { value: '1', label: 'PHP entry point for storefront, admin, REST and GraphQL requests' },
      scene: { active: ['browser', 'web', 'index'], packet: 'index', packetLabel: 'GET /customer/account/login' },
      learn: 0,
    },
    {
      title: 'Bootstrap',
      kind: 'Code',
      body: [
        '`index.php` is only a few lines. It loads `app/bootstrap.php` (PHP version check, Composer autoloader), creates a **Bootstrap**, asks it for the application class and runs it.',
        'Creating the Bootstrap builds the **ObjectManager**; `createApplication()` then asks it for `Http`. From here on, nearly every object is created through dependency injection.',
      ],
      scene: { active: ['index', 'boot'], packet: 'boot' },
      code: {
        file: 'pub/index.php (excerpt)',
        lang: 'php',
        snippet: `use Magento\\Framework\\App\\Bootstrap;

require __DIR__ . '/../app/bootstrap.php';
$bootstrap = Bootstrap::create(BP, $_SERVER);
$app = $bootstrap->createApplication(\\Magento\\Framework\\App\\Http::class);
$bootstrap->run($app);`,
        focus: [4, 5, 6],
      },
      learn: 1,
    },
    {
      title: 'The application picks an area',
      kind: 'Concept',
      body: [
        '`Bootstrap::run()` sets an error handler, checks maintenance mode and installation, then calls `Http::launch()`. That first works out the **area** from the URL front name: `frontend`, `adminhtml`, `webapi_rest`, `webapi_soap` or `graphql`.',
        'It then loads that area\'s extra configuration (`etc/frontend/di.xml`, `etc/adminhtml/di.xml`, …) on top of the global one. The same interface can resolve to a different class in each area.',
      ],
      stat: { value: 'Area', label: 'decides which di.xml, routes, layout and events apply to this request' },
      scene: { active: ['boot', 'http'], packet: 'http' },
      learn: 2,
    },
    {
      title: 'The front controller',
      kind: 'Concept',
      body: [
        '`Http::launch()` asks the **FrontController** to `dispatch()` the request.',
        'Because the front controller is created through DI, it can be wrapped by **plugins**. The built-in full page cache does exactly that: on a cache hit it answers here, before any router or controller runs.',
      ],
      scene: { active: ['http', 'front'], packet: 'front', fpcNote: true },
      learn: 3,
    },
    {
      title: 'The router chain',
      kind: 'Flow',
      body: [
        'The front controller holds an ordered **router list**. Each router gets the request and either returns an Action instance or gives up.',
        'The order comes from each router\'s `sortOrder` in `di.xml`. Typical frontend routers are `robots`, `urlrewrite`, `standard`, `cms` and a `default` fallback that renders the 404.',
      ],
      scene: { active: ['front', 'routers'], packet: 'routers', show: allRouters },
    },
    {
      title: 'First match wins',
      kind: 'Code',
      body: [
        '`robots` and `urlrewrite` have nothing for this URL. The **standard** router splits the path into front name `customer`, controller `account`, action `login`.',
        'The front name maps to module `Magento_Customer`, so the action class is `Magento\\Customer\\Controller\\Account\\Login`. A product URL like `blue-shirt.html` is caught earlier by `urlrewrite`, which rewrites the path to `catalog/product/view/...` and returns a `Forward`, so the loop runs again.',
      ],
      scene: {
        active: ['routers'],
        packet: 'routers',
        show: allRouters,
        miss: ['robots', 'urlrewrite'],
        match: 'standard',
      },
      code: {
        file: 'FrontController (simplified)',
        lang: 'php',
        snippet: `foreach ($this->_routerList as $router) {
    $actionInstance = $router->match($request);
    if ($actionInstance) {
        $result = $this->processRequest($request, $actionInstance);
        break;
    }
}`,
        focus: [2, 3, 4],
      },
      learn: 4,
    },
    {
      title: 'The action runs',
      kind: 'Flow',
      body: [
        'The matched controller\'s `execute()` holds the request logic. It talks to repositories and services, then **returns a result object** instead of echoing HTML.',
        'Common results are a `Page` (from `PageFactory`), `Json`, `Redirect` or `Forward`. Returning objects keeps controllers testable and lets plugins change the result before it is rendered.',
      ],
      scene: { active: ['routers', 'action'], packet: 'action' },
      learn: 5,
    },
    {
      title: 'Render and respond',
      kind: 'Flow',
      body: [
        'Back in `Http::launch()` the result renders itself into the response: for a `Page` that means layout XML → blocks → `.phtml` templates → HTML.',
        'Just before returning, `launch()` dispatches `controller_front_send_response_before`. Finally `Bootstrap::run()` calls `sendResponse()` and the headers and body go back to the browser.',
      ],
      scene: { active: ['action', 'result', 'response', 'browser'], packet: 'response', packetLabel: '200 OK' },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**index.php → Bootstrap → Http (area) → FrontController → routers → Action → Result → Response.**',
        'Every extension point you will meet later hangs off this path: DI preferences replace classes, plugins wrap methods such as `dispatch()`, and events fire at fixed points along the way.',
      ],
      scene: { active: chain, packet: 'browser' },
    },
  ],
};
