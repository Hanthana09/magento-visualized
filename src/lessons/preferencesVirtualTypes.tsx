// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/etc/di.xml (preference ProductRepositoryInterface; type Magento\Catalog\Model\Session
//     argument storage; virtualType Magento\Catalog\Model\Session\Storage of Framework\Session\Storage, namespace catalog)
//   lib/internal/Magento/Framework/Session/Storage.php::__construct($namespace = 'default', array $data = [])
//   app/etc/di.xml (FrontControllerInterface → App\FrontController)
//   app/code/Magento/Webapi/etc/webapi_rest/di.xml (FrontControllerInterface → Webapi\Controller\Rest)
//   lib/internal/Magento/Framework/ObjectManager/Config/Config.php::_mergeConfiguration (later preference overwrites,
//     arguments array_replace, shared), getPreference, getInstanceType, _collectConfiguration (virtual types and
//     parent classes/interfaces inherit arguments; array_replace_recursive)
//   lib/internal/Magento/Framework/ObjectManager/etc/config.xsd + Data/etc/argument/types.xsd (argument xsi:types)
//   app/code/Magento/Developer/Console/Command/DiInfoCommand.php (dev:di:info <class>, GLOBAL area only)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Preferences, per-area preferences and a virtual type',
  text: {
    iface: { label: 'ProductRepositoryInterface', sub: 'what callers ask for' },
    impl: { label: 'Model\\ProductRepository', sub: 'what they get' },
    fc: { label: 'FrontControllerInterface', sub: 'one interface' },
    fcFront: { label: 'App\\FrontController', sub: 'app/etc/di.xml' },
    fcRest: { label: 'Webapi\\Controller\\Rest', sub: 'webapi_rest/di.xml' },
    session: { label: 'Catalog\\Model\\Session', sub: 'argument "storage"' },
    vtype: { label: 'Session\\Storage (virtual)', sub: 'namespace = catalog' },
    real: { label: 'Framework\\Session\\Storage', sub: 'the real class' },
  },
  edges: [
    ['iface', 'impl'],
    ['fc', 'fcFront'],
    ['fc', 'fcRest'],
    ['session', 'vtype'],
    ['vtype', 'real'],
  ],
  wide: {
    viewBox: '0 0 1000 440',
    groups: {
      preference: { x: 10, y: 8, w: 980, h: 128, label: 'preference' },
      area: { x: 10, y: 146, w: 980, h: 140, label: 'per-area preference' },
      virtual: { x: 10, y: 296, w: 980, h: 136, label: 'arguments + virtualType' },
    },
    nodes: {
      iface: { x: 360, y: 78, w: 250 },
      impl: { x: 740, y: 78, w: 240 },
      fc: { x: 360, y: 222, w: 250 },
      fcFront: { x: 740, y: 192, w: 240, h: 46 },
      fcRest: { x: 740, y: 250, w: 240, h: 46 },
      session: { x: 260, y: 370, w: 220 },
      vtype: { x: 530, y: 370, w: 240 },
      real: { x: 810, y: 370, w: 240 },
    },
  },
  narrow: {
    viewBox: '0 0 400 620',
    groups: {
      preference: { x: 6, y: 6, w: 388, h: 150, label: 'preference' },
      area: { x: 6, y: 164, w: 388, h: 190, label: 'per-area preference' },
      virtual: { x: 6, y: 362, w: 388, h: 250, label: 'arguments + virtualType' },
    },
    nodes: {
      iface: { x: 200, y: 62, w: 270, h: 44 },
      impl: { x: 200, y: 124, w: 250, h: 44 },
      fc: { x: 200, y: 220, w: 270, h: 44 },
      fcFront: { x: 104, y: 300, w: 188, h: 46 },
      fcRest: { x: 296, y: 300, w: 188, h: 46 },
      session: { x: 200, y: 418, w: 260, h: 44 },
      vtype: { x: 200, y: 488, w: 260, h: 44 },
      real: { x: 200, y: 558, w: 260, h: 44 },
    },
  },
});

export const preferencesVirtualTypes: Lesson<FlowState> = {
  id: 'preferences-virtual-types',
  title: 'Preferences & Virtual Types',
  summary:
    'The three knobs di.xml gives you over a class: which class to use, how to construct it, and named variants without new PHP.',
  minutes: 7,
  learn: [
    'What a preference does, and why the last one wins',
    'How per-area preferences work',
    'How to set constructor arguments in di.xml',
    'What a virtual type is for',
    'How arguments are inherited, and how to inspect the result',
  ],
  ...flow,
  steps: [
    {
      title: 'Three knobs',
      kind: 'Concept',
      body: [
        '`di.xml` lets a module say **which class** answers a type (`<preference>`), **how to build** it (`<type>` with `<arguments>`) and define **named variants** of a class with different arguments (`<virtualType>`).',
        'All three are read by the ObjectManager; none of them needs a change to the classes involved.',
      ],
      scene: { active: [], groups: ['preference', 'area', 'virtual'] },
    },
    {
      title: 'Preference',
      kind: 'Code',
      body: [
        'A preference maps a requested type to the class to build. Usually that is an interface to its implementation; it can also map a class to a subclass to replace it everywhere.',
        'Every class that type-hints `ProductRepositoryInterface` gets `Model\\ProductRepository`.',
      ],
      scene: { active: ['iface', 'impl'], groups: ['preference'] },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<preference for="Magento\\Catalog\\Api\\ProductRepositoryInterface"
            type="Magento\\Catalog\\Model\\ProductRepository" />`,
        focus: [1, 2],
      },
    },
    {
      title: 'The last preference wins',
      kind: 'Code',
      body: [
        'Preferences are stored one per type. When two modules declare one for the same type, the module merged later overwrites the other: no error, no warning.',
        'That makes class-replacing preferences fragile between modules. Use `<sequence>` to control which one loads last, and prefer plugins when you only need to change behaviour.',
      ],
      scene: { active: ['iface', 'impl'], groups: ['preference'] },
      code: {
        file: 'ObjectManager\\Config\\Config::_mergeConfiguration() (excerpt)',
        lang: 'php',
        snippet: `case 'preferences':
    foreach ($curConfig as $for => $to) {
        $this->_preferences[ltrim($for, '\\\\')] = ltrim($to, '\\\\');
    }
    break;`,
        focus: [3],
      },
      learn: 0,
    },
    {
      title: 'Per-area preferences',
      kind: 'Code',
      body: [
        'Global config says `FrontControllerInterface` means `App\\FrontController`. In the `webapi_rest` area, `Magento_Webapi`\'s `etc/webapi_rest/di.xml` overrides that with `Webapi\\Controller\\Rest`.',
        'Area config is merged after global config when the area starts, so the area version wins for that request only.',
      ],
      scene: { active: ['fc', 'fcFront', 'fcRest'], groups: ['area'] },
      code: {
        file: 'app/etc/di.xml and Webapi/etc/webapi_rest/di.xml (excerpts)',
        lang: 'xml',
        snippet: `<!-- app/etc/di.xml -->
<preference for="Magento\\Framework\\App\\FrontControllerInterface"
            type="Magento\\Framework\\App\\FrontController" />
<!-- Magento/Webapi/etc/webapi_rest/di.xml -->
<preference for="Magento\\Framework\\App\\FrontControllerInterface"
            type="Magento\\Webapi\\Controller\\Rest" />`,
        focus: [3, 6],
      },
      learn: 1,
    },
    {
      title: 'Constructor arguments',
      kind: 'Code',
      body: [
        '`<type>` sets values for named constructor parameters. `xsi:type` says how to read the value: `string`, `boolean`, `number`, `null`, `const`, `init_parameter`, `array` or `object`.',
        'Here `Catalog\\Model\\Session` gets an object named `Magento\\Catalog\\Model\\Session\\Storage` for its `$storage` parameter. No PHP class has that name.',
      ],
      scene: { active: ['session', 'vtype'], groups: ['virtual'] },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<type name="Magento\\Catalog\\Model\\Session">
    <arguments>
        <argument name="storage" xsi:type="object">Magento\\Catalog\\Model\\Session\\Storage</argument>
    </arguments>
</type>`,
        focus: [3],
      },
      learn: 2,
    },
    {
      title: 'Virtual types',
      kind: 'Code',
      body: [
        'A `<virtualType>` is a name for "this real class, built with these arguments". The ObjectManager maps the name to `Framework\\Session\\Storage` and passes `namespace = catalog`.',
        'So each module gets its own session namespace from one generic class, without writing a subclass.',
      ],
      scene: { active: ['session', 'vtype', 'real'], groups: ['virtual'] },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<virtualType name="Magento\\Catalog\\Model\\Session\\Storage"
             type="Magento\\Framework\\Session\\Storage">
    <arguments>
        <argument name="namespace" xsi:type="string">catalog</argument>
    </arguments>
</virtualType>`,
        focus: [1, 2, 4],
      },
      learn: 3,
    },
    {
      title: 'Inheritance and inspection',
      kind: 'Code',
      body: [
        'Arguments configured on a parent class or interface apply to its subclasses; a virtual type starts from its real class\'s arguments and overrides them. `array` arguments from several modules are merged item by item, which is how modules add entries to shared lists.',
        '`bin/magento dev:di:info` prints a class\'s preference, constructor arguments and plugins as configured in the global area.',
      ],
      scene: { active: ['vtype', 'real'], groups: ['virtual'] },
      code: {
        file: 'shell',
        lang: 'js',
        snippet: `bin/magento dev:di:info "Magento\\Catalog\\Model\\Session"`,
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**preference** picks the class (last one wins, per area), **type arguments** configure its constructor, **virtualType** names a configured variant of a real class.',
        'Next: the classes Magento writes for you: factories, proxies and interceptors.',
      ],
      scene: {
        active: ['iface', 'impl', 'fc', 'fcFront', 'fcRest', 'session', 'vtype', 'real'],
        groups: ['preference', 'area', 'virtual'],
      },
    },
  ],
};
