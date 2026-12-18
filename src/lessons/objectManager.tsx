// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/Controller/Account/LoginPost.php::__construct
//   app/code/Magento/Customer/etc/di.xml (AccountManagementInterface → Model\AccountManagement)
//   lib/internal/Magento/Framework/ObjectManager/ObjectManager.php::create, get (shared instances)
//   lib/internal/Magento/Framework/ObjectManager/Config/Config.php::getPreference (chain, circular LogicException),
//     getInstanceType (virtual types), isShared (shared unless shared="false"), _mergeConfiguration
//   lib/internal/Magento/Framework/ObjectManager/Factory/Dynamic/Developer.php::create, _resolveArguments
//     (di.xml arguments merged with create() arguments; circular dependency LogicException)
//   lib/internal/Magento/Framework/ObjectManager/Factory/AbstractFactory.php::getResolvedArgument, resolveArgument
//   lib/internal/Magento/Framework/App/ObjectManagerFactory.php::_loadPrimaryConfig (app/etc/di.xml, "primary"),
//     App/ObjectManager/Environment/{Developer,Compiled}.php::configureObjectManager (loads area "global")
//   lib/internal/Magento/Framework/App/Http.php::launch (area DI config), EnvironmentFactory (compiled metadata)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const deps = ['d1', 'd2', 'd3'];

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'The ObjectManager building a controller and its dependencies',
  text: {
    request: { label: 'LoginPost', sub: 'requested class' },
    om: { label: 'ObjectManager', sub: 'get() · create()' },
    config: { label: 'Config', sub: 'preferences · arguments' },
    defs: { label: 'Definitions', sub: 'constructor parameters' },
    factory: { label: 'Factory', sub: 'resolve args → new' },
    pool: { label: 'Shared instances', sub: 'one per type' },
    d1: { label: 'AccountManagement', sub: 'for AccountManagementInterface' },
    d2: { label: 'Customer\\Model\\Session', sub: 'shared' },
    d3: { label: '…4 more', sub: 'Context · Url · Validator …' },
  },
  edges: [
    ['request', 'om'],
    ['om', 'config'],
    ['om', 'factory'],
    ['factory', 'defs'],
    ['factory', 'pool'],
    ['factory', 'd1'],
    ['factory', 'd2'],
    ['factory', 'd3'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      request: { x: 110, y: 210, w: 170 },
      om: { x: 340, y: 210, w: 180 },
      config: { x: 340, y: 70, w: 200 },
      defs: { x: 590, y: 70, w: 200 },
      factory: { x: 590, y: 210, w: 180 },
      pool: { x: 590, y: 350, w: 190 },
      d1: { x: 860, y: 120, w: 230 },
      d2: { x: 860, y: 210, w: 230 },
      d3: { x: 860, y: 300, w: 230 },
    },
  },
  narrow: {
    viewBox: '0 0 400 420',
    hideEdges: ['factory>d3', 'factory>pool'],
    nodes: {
      request: { x: 105, y: 40, w: 186, h: 48 },
      om: { x: 295, y: 40, w: 186, h: 48 },
      config: { x: 105, y: 122, w: 186, h: 48 },
      defs: { x: 295, y: 122, w: 186, h: 48 },
      factory: { x: 200, y: 205, w: 220, h: 48 },
      d1: { x: 105, y: 295, w: 190, h: 50 },
      d2: { x: 295, y: 295, w: 186, h: 50 },
      d3: { x: 105, y: 375, w: 190, h: 50 },
      pool: { x: 295, y: 375, w: 186, h: 50 },
    },
  },
});

export const objectManager: Lesson<FlowState> = {
  id: 'object-manager',
  title: 'ObjectManager & di.xml',
  summary:
    'How Magento builds objects: constructor injection, get() versus create(), argument resolution and where di.xml config comes from.',
  minutes: 8,
  learn: [
    'What the ObjectManager does for constructor injection',
    'get() versus create(), and shared instances',
    'How each constructor argument is resolved',
    'Where DI config comes from and how it merges',
    'Why your code should not call the ObjectManager',
  ],
  ...flow,
  steps: [
    {
      title: 'Ask, don\'t build',
      kind: 'Code',
      body: [
        'Magento classes never `new` their collaborators. They list them as type-hinted constructor parameters, and the **ObjectManager** builds the whole graph.',
        'Coming from Symfony or Laravel, the differences are: config is XML (`di.xml`), every class is autowired, and objects are shared by default.',
      ],
      scene: { active: ['request', 'om', ...deps] },
      code: {
        file: 'Customer\\Controller\\Account\\LoginPost::__construct() (excerpt)',
        lang: 'php',
        snippet: `public function __construct(
    Context $context,
    Session $customerSession,
    AccountManagementInterface $customerAccountManagement,
    CustomerUrl $customerHelperData,
    Validator $formKeyValidator,
    AccountRedirect $accountRedirect
) {`,
        focus: [3, 4],
      },
      learn: 0,
    },
    {
      title: 'get() and create()',
      kind: 'Code',
      body: [
        '`get()` returns the one shared instance of a type, creating it on first use. `create()` always builds a new one.',
        'Both first resolve the type through its **preference**, so asking for an interface gives you the configured class.',
      ],
      scene: { active: ['request', 'om', 'factory', 'pool'] },
      code: {
        file: 'Magento\\Framework\\ObjectManager\\ObjectManager (simplified)',
        lang: 'php',
        snippet: `public function create($type, array $arguments = [])
{
    return $this->_factory->create($this->_config->getPreference($type), $arguments);
}

public function get($type)
{
    $type = $this->_config->getPreference(\\ltrim($type, '\\\\'));
    if (!isset($this->_sharedInstances[$type])) {
        $this->_sharedInstances[$type] = $this->_factory->create($type);
    }
    return $this->_sharedInstances[$type];
}`,
        focus: [3, 9, 10],
      },
      learn: 1,
    },
    {
      title: 'Preferences',
      kind: 'Flow',
      body: [
        '`getPreference()` follows `<preference>` entries until it reaches a type with none; a loop throws a `LogicException`. `Magento_Customer` maps `AccountManagementInterface` to `Model\\AccountManagement`.',
        'The factory then maps a virtual type name to its real class. Both get their own lesson next.',
      ],
      scene: { active: ['om', 'config', 'd1'] },
    },
    {
      title: 'Resolving each argument',
      kind: 'Code',
      body: [
        'The factory reads the constructor\'s parameters (name, type, required, default). Arguments passed to `create()` win, then arguments from `di.xml`, then the type hint, then the default value.',
        'A required parameter with no type and no configured value throws. Two classes that need each other throw a circular-dependency `LogicException`.',
      ],
      scene: { active: ['factory', 'defs', 'config'] },
      code: {
        file: 'AbstractFactory::getResolvedArgument() (simplified)',
        lang: 'php',
        snippet: `if (array_key_exists($paramName, $arguments)) {
    $argument = $arguments[$paramName];    // create() args, merged over di.xml
} elseif ($paramRequired) {
    if ($paramType) {
        $argument = ['instance' => $paramType]; // build from the type hint
    } else {
        throw new \\BadMethodCallException('Missing required argument ...');
    }
} else {
    $argument = $paramDefault;
}`,
        focus: [2, 5, 10],
      },
      learn: 2,
    },
    {
      title: 'Shared by default',
      kind: 'Code',
      body: [
        'Object arguments are fetched with `get()` unless the type is declared `shared="false"` or the argument itself sets `shared`.',
        'So every class that asks for `Customer\\Model\\Session` in one request gets the same object. That is what you want for services, and wrong for models you need several of. Factories (later) solve that.',
      ],
      scene: { active: ['factory', 'pool', 'd2'] },
      code: {
        file: 'AbstractFactory::resolveArgument() (simplified)',
        lang: 'php',
        snippet: `$isShared = $argument['shared'] ?? $this->config->isShared($argumentType);
$argument = $isShared
    ? $this->objectManager->get($argumentType)
    : $this->objectManager->create($argumentType);`,
        focus: [1, 3],
      },
    },
    {
      title: 'Where the config comes from',
      kind: 'Flow',
      body: [
        'At boot Magento reads `app/etc/di.xml`, then every enabled module\'s `etc/di.xml` in module order (area `global`). `Http::launch()` adds the current area\'s `etc/<area>/di.xml`.',
        'A later preference for the same type replaces the earlier one; arguments are merged by name. Once `setup:di:compile` has run, all of this comes precompiled from `generated/metadata/`.',
      ],
      scene: { active: ['om', 'config'] },
      learn: 3,
    },
    {
      title: 'Don\'t call it yourself',
      kind: 'Concept',
      body: [
        'Generated factories and proxies use the ObjectManager internally. Your classes should not: asking for dependencies in the constructor keeps them visible, testable and replaceable in `di.xml`.',
        'If you need new instances at runtime, inject a **factory**; if a dependency is expensive and often unused, inject a **proxy**.',
      ],
      scene: { active: ['request', ...deps] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Type → preference → constructor parameters → arguments (create, di.xml, type hint, default) → shared or new.**',
        'Config merges from `app/etc/di.xml`, module `etc/di.xml` and the area\'s `di.xml`. Next: preferences and virtual types in detail.',
      ],
      scene: { active: ['request', 'om', 'config', 'defs', 'factory', 'pool', ...deps] },
    },
  ],
};
