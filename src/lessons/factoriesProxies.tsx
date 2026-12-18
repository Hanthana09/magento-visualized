// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/Model/ProductRepository.php (injects ProductFactory; no ProductFactory.php in the repo)
//   lib/internal/Magento/Framework/ObjectManager/Code/Generator/Factory.php (create(): objectManager->create($_instanceName, $data))
//   lib/internal/Magento/Framework/ObjectManager/Code/Generator/Proxy.php (extends the class or implements the interface,
//     plus NoninterceptableInterface; _getSubject() uses get() when shared, else create())
//   lib/internal/Magento/Framework/Code/Generator.php::generateClass (entity chosen by class-name suffix)
//   lib/internal/Magento/Framework/Code/Generator/Autoloader.php::load (generates only if the class does not exist)
//   lib/internal/Magento/Framework/ObjectManager/DefinitionFactory.php (registers that autoloader)
//   app/code/Magento/Catalog/etc/di.xml (Product\Collection argument customerSession = Customer\Model\Session\Proxy)
//   app/code/Magento/Customer/etc/di.xml (Customer\Model\Session arguments use several \Proxy classes)
//   lib/internal/Magento/Framework/Interception/ObjectManager/Config/Developer.php::getInstanceType (\Interceptor)
//   lib/internal/Magento/Framework/Code/Generator/Io.php (generated/code), App/Filesystem/DirectoryList.php
//   setup/src/Magento/Setup/Model/Installer.php::cleanupGeneratedFiles, Module/Di/App/Task/OperationFactory.php
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Generated factories, proxies and interceptors',
  text: {
    repo: { label: 'ProductRepository', sub: 'needs many products' },
    factory: { label: 'ProductFactory', sub: 'generated' },
    p1: { label: 'Product #1', sub: 'new instance' },
    p2: { label: 'Product #2', sub: 'new instance' },
    collection: { label: 'Product\\Collection', sub: 'may need the session' },
    proxy: { label: 'Session\\Proxy', sub: 'generated · lazy' },
    session: { label: 'Customer\\Model\\Session', sub: 'built on first call' },
    calc: { label: 'Calculator', sub: 'has plugins' },
    interceptor: { label: 'Calculator\\Interceptor', sub: 'generated' },
  },
  edges: [
    ['repo', 'factory'],
    ['factory', 'p1'],
    ['factory', 'p2'],
    ['collection', 'proxy'],
    ['proxy', 'session'],
    ['calc', 'interceptor'],
  ],
  wide: {
    viewBox: '0 0 1000 440',
    groups: { generated: { x: 330, y: 8, w: 300, h: 424, label: 'generated/code' } },
    nodes: {
      repo: { x: 160, y: 80, w: 210 },
      factory: { x: 480, y: 80, w: 200 },
      p1: { x: 820, y: 50, w: 190, h: 48 },
      p2: { x: 820, y: 112, w: 190, h: 48 },
      collection: { x: 160, y: 230, w: 210 },
      proxy: { x: 480, y: 230, w: 200 },
      session: { x: 820, y: 230, w: 220 },
      calc: { x: 160, y: 370, w: 210 },
      interceptor: { x: 480, y: 370, w: 230 },
    },
  },
  narrow: {
    viewBox: '0 0 400 420',
    nodes: {
      repo: { x: 104, y: 36, w: 190, h: 46 },
      factory: { x: 296, y: 36, w: 186, h: 46 },
      p1: { x: 104, y: 106, w: 170, h: 42 },
      p2: { x: 296, y: 106, w: 170, h: 42 },
      collection: { x: 104, y: 196, w: 190, h: 46 },
      proxy: { x: 296, y: 196, w: 186, h: 46 },
      session: { x: 200, y: 272, w: 250, h: 46 },
      calc: { x: 104, y: 372, w: 190, h: 46 },
      interceptor: { x: 296, y: 372, w: 186, h: 46 },
    },
  },
});

export const factoriesProxies: Lesson<FlowState> = {
  id: 'factories-proxies',
  title: 'Factories, Proxies & Generated Code',
  summary:
    'The classes Magento writes for you: factories for new instances, proxies for lazy dependencies, interceptors for plugins, and the generated/ folder they live in.',
  minutes: 7,
  learn: [
    'Why you inject a factory instead of calling new',
    'How Magento generates a class from its name',
    'What a proxy defers, and how to switch one on',
    'Where interceptors come from',
    'What lives in generated/ and when it is rebuilt',
  ],
  ...flow,
  steps: [
    {
      title: 'When shared is wrong',
      kind: 'Concept',
      body: [
        'Constructor injection gives you shared services. Two needs don\'t fit: **many new instances** of a model, and an **expensive dependency** you may never use.',
        'Magento answers both with generated classes: a **factory** and a **proxy**. A third kind, the **interceptor**, makes plugins work.',
      ],
      scene: { active: ['factory', 'proxy', 'interceptor'], groups: ['generated'] },
    },
    {
      title: 'Factories',
      kind: 'Code',
      body: [
        '`ProductRepository` asks for `ProductFactory` and calls `create()` whenever it needs a fresh `Product`. There is no `ProductFactory.php` in `Magento_Catalog`: it is generated.',
        'Its `create()` passes your `$data` to `ObjectManager::create()`, so your class never touches the ObjectManager itself.',
      ],
      scene: { active: ['repo', 'factory', 'p1', 'p2'], groups: ['generated'] },
      code: {
        file: 'generated ProductFactory::create() (from the Factory generator template)',
        lang: 'php',
        snippet: `public function create(array $data = [])
{
    return $this->_objectManager->create($this->_instanceName, $data);
}`,
        focus: [3],
      },
      learn: 0,
    },
    {
      title: 'Generated from the name',
      kind: 'Code',
      body: [
        'When PHP can\'t find a class, Magento\'s autoloader checks its name suffix: `Factory`, `\\Proxy`, `\\Interceptor` and a few more. It strips the suffix, finds the source class and writes the new class to `generated/code/`.',
        'So `Magento\\Catalog\\Model\\ProductFactory` is a factory for `Magento\\Catalog\\Model\\Product`. You only have to type-hint it.',
      ],
      scene: { active: ['factory'], groups: ['generated'] },
      code: {
        file: 'Magento\\Framework\\Code\\Generator::generateClass() (simplified)',
        lang: 'php',
        snippet: `foreach ($this->_generatedEntities as $entityType => $generatorClass) {
    // e.g. 'factory' => Factory generator, 'proxy' => Proxy generator
    if (str_ends_with($className, ucfirst($entityType))) {
        $sourceClassName = rtrim(substr($className, 0, -strlen($entityType)), '\\\\');
        break;
    }
}`,
        focus: [3, 4],
      },
      learn: 1,
    },
    {
      title: 'Proxies',
      kind: 'Code',
      body: [
        'A proxy extends the real class (or implements the interface) and holds no real object until a method is called. Then it fetches it from the ObjectManager and forwards the call.',
        '`Customer\\Model\\Session` starts a PHP session, so a product collection that only sometimes needs it gets `Session\\Proxy` instead.',
      ],
      scene: { active: ['collection', 'proxy'], groups: ['generated'] },
      code: {
        file: 'generated Proxy::_getSubject() (from the Proxy generator template)',
        lang: 'php',
        snippet: `if (!$this->_subject) {
    $this->_subject = true === $this->_isShared
        ? $this->_objectManager->get($this->_instanceName)
        : $this->_objectManager->create($this->_instanceName);
}
return $this->_subject;`,
        focus: [2, 3],
      },
    },
    {
      title: 'Configured, not coded',
      kind: 'Code',
      body: [
        'The collection still type-hints `Customer\\Model\\Session`. `di.xml` swaps in the proxy for that one argument, and because the proxy extends the class, the type check passes.',
        'The real session object is only built on the first method call.',
      ],
      scene: { active: ['collection', 'proxy', 'session'], groups: ['generated'] },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<type name="Magento\\Catalog\\Model\\ResourceModel\\Product\\Collection">
    <arguments>
        <argument name="customerSession" xsi:type="object">Magento\\Customer\\Model\\Session\\Proxy</argument>
    </arguments>
</type>`,
        focus: [3],
      },
      learn: 2,
    },
    {
      title: 'Interceptors',
      kind: 'Flow',
      body: [
        'When a type has plugins, the ObjectManager builds `Type\\Interceptor` instead, a generated subclass that runs the plugin chain around each public method.',
        'Proxies are never intercepted; the real object behind them is.',
      ],
      scene: { active: ['calc', 'interceptor'], groups: ['generated'] },
      learn: 3,
    },
    {
      title: 'The generated/ folder',
      kind: 'Concept',
      body: [
        '`generated/code/` holds factories, proxies, interceptors and a few other generated types; `generated/metadata/` holds compiled DI config. `setup:di:compile` writes everything up front, otherwise classes appear on first use.',
        'A file that already exists is not rewritten, so after changing a constructor or adding a plugin, clear `generated/code` (`setup:upgrade` does) or recompile.',
      ],
      scene: { active: ['factory', 'proxy', 'interceptor'], groups: ['generated'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Factory** for new instances, **Proxy** for lazy dependencies, **Interceptor** for plugins. All three are generated from a class name suffix into `generated/code/`.',
        'Next chapter: extending Magento with plugins, events and preferences.',
      ],
      scene: {
        active: ['repo', 'factory', 'p1', 'p2', 'collection', 'proxy', 'session', 'calc', 'interceptor'],
        groups: ['generated'],
      },
    },
  ],
};
