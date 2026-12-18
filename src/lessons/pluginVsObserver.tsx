// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2). This lesson draws on facts verified for the
// previous lessons; the behaviour it relies on comes from:
//   lib/internal/Magento/Framework/ObjectManager/Config/Config.php::_mergeConfiguration (one preference per type,
//     later overwrites)
//   lib/internal/Magento/Framework/Interception/Interceptor.php::___callPlugins (closure per call, around may skip
//     $proceed), Interception/Code/Generator/Interceptor.php (public, non-static, non-final methods only)
//   lib/internal/Magento/Framework/Event/Manager.php::dispatch (synchronous, return value ignored)
//   app/code/Magento/Catalog/etc/di.xml (preference ProductRepositoryInterface → Model\ProductRepository)
// The decision order itself is guidance, not a framework rule.
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Choosing between an observer, a plugin and a preference',
  text: {
    change: { label: 'Your change', sub: 'what do you need?' },
    qEvent: { label: 'Event at that moment?', sub: 'and you only react' },
    qMethod: { label: 'Public method to adjust?', sub: 'arguments or result' },
    qReplace: { label: 'Must replace the class?', sub: 'last resort' },
    observer: { label: 'Observer', sub: 'events.xml' },
    plugin: { label: 'Plugin', sub: 'di.xml <plugin>' },
    preference: { label: 'Preference', sub: 'di.xml <preference>' },
  },
  edges: [
    ['change', 'qEvent'],
    ['qEvent', 'observer'],
    ['qEvent', 'qMethod'],
    ['qMethod', 'plugin'],
    ['qMethod', 'qReplace'],
    ['qReplace', 'preference'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      change: { x: 130, y: 70, w: 190 },
      qEvent: { x: 420, y: 70, w: 250 },
      observer: { x: 800, y: 70, w: 210 },
      qMethod: { x: 420, y: 210, w: 250 },
      plugin: { x: 800, y: 210, w: 210 },
      qReplace: { x: 420, y: 350, w: 250 },
      preference: { x: 800, y: 350, w: 210 },
    },
  },
  narrow: {
    viewBox: '0 0 400 350',
    nodes: {
      change: { x: 200, y: 36, w: 220, h: 44 },
      qEvent: { x: 112, y: 125, w: 210, h: 50 },
      observer: { x: 310, y: 125, w: 160, h: 50 },
      qMethod: { x: 112, y: 215, w: 210, h: 50 },
      plugin: { x: 310, y: 215, w: 160, h: 50 },
      qReplace: { x: 112, y: 305, w: 210, h: 50 },
      preference: { x: 310, y: 305, w: 160, h: 50 },
    },
  },
});

export const pluginVsObserver: Lesson<FlowState> = {
  id: 'plugin-vs-observer',
  title: 'Plugin vs Observer vs Preference',
  summary:
    'Three ways to change core behaviour, what each one can reach, what each costs, and an order for choosing.',
  minutes: 6,
  learn: [
    'What a preference replaces, and why it conflicts',
    'What plugins can change, and what they cost',
    'What observers can and cannot do',
    'An order for choosing between them',
    'Where preferences are the right tool',
  ],
  ...flow,
  steps: [
    {
      title: 'Three tools',
      kind: 'Concept',
      body: [
        'You can change core behaviour without editing core in three ways: **observe** an event, **plug into** a public method, or **prefer** your own class for a type.',
        'They differ in what they can reach and in how well they coexist with other modules doing the same.',
      ],
      scene: { active: ['observer', 'plugin', 'preference'] },
    },
    {
      title: 'Preference: replace',
      kind: 'Concept',
      body: [
        'A preference swaps the whole class for every caller. You can change anything, including protected logic in a subclass, but you now own the full contract of that class across upgrades.',
        'Only one preference per type survives: if two modules prefer different classes for the same type, the one merged last silently wins.',
      ],
      stat: { value: '1', label: 'preference per type; the module merged last wins' },
      scene: { active: ['preference'] },
      learn: 0,
    },
    {
      title: 'Plugin: adjust',
      kind: 'Code',
      body: [
        'A plugin changes arguments, results, or wraps a public method, and any number of modules can stack plugins on one method, ordered by `sortOrder`.',
        'The cost is real but small: the generated interceptor runs a closure-based chain on every call of an intercepted method, and each `around` adds a level. It cannot reach protected, static or final code.',
      ],
      scene: { active: ['plugin'] },
      code: {
        file: 'Interceptor::___callPlugins() (simplified)',
        lang: 'php',
        snippet: `$next = function (...$arguments) use (&$pluginInfo, &$next /* ... */) {
    // befores, then the around (or the original), then afters
};
$result = $next(...array_values($arguments));`,
        focus: [1, 4],
      },
      learn: 1,
    },
    {
      title: 'Observer: react',
      kind: 'Concept',
      body: [
        'An observer runs where an event is dispatched and receives the event data. It cannot change a method\'s return value and it cannot run anywhere no event is dispatched.',
        'In return it is the loosest coupling of the three: many modules can observe the same event without knowing about each other.',
      ],
      scene: { active: ['observer'] },
      learn: 2,
    },
    {
      title: 'First: is there an event?',
      kind: 'Flow',
      body: [
        'If an event is dispatched at the right moment and you only need to react (send something, log, update another record, change the passed object), use an **observer**.',
        'Look for events in the code you are extending: `dispatch(` calls, plus the `<prefix>_save_after` style events every model fires.',
      ],
      scene: { active: ['change', 'qEvent', 'observer'], match: 'observer' },
    },
    {
      title: 'Then: a public method?',
      kind: 'Flow',
      body: [
        'If you need to change what a public method receives or returns, use a **plugin**. Prefer `before` and `after`; use `around` only when you must skip or wrap the call, because it nests every plugin sorted after it and can stop them from running.',
        'Plug into the service contract interface when there is one, so every implementation is covered.',
      ],
      scene: { active: ['change', 'qEvent', 'qMethod', 'plugin'], match: 'plugin', miss: ['observer'] },
      learn: 3,
    },
    {
      title: 'Last: a preference',
      kind: 'Code',
      body: [
        'Replace a class only when the behaviour you need is in protected or private code, a constructor, or a final or static method, and accept the risk of colliding with another module.',
        'Preferences are the normal tool for one job: binding **your own** interfaces to your classes, exactly as core does.',
      ],
      scene: {
        active: ['change', 'qEvent', 'qMethod', 'qReplace', 'preference'],
        match: 'preference',
        miss: ['observer', 'plugin'],
      },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<preference for="Magento\\Catalog\\Api\\ProductRepositoryInterface"
            type="Magento\\Catalog\\Model\\ProductRepository" />`,
        focus: [1, 2],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Observer** if an event exists and you react, **plugin** if a public method\'s input or output must change, **preference** to bind your interfaces or as a last resort.',
        'That completes the extension toolbox. Try plugin ordering for yourself in the **Playground** tab.',
      ],
      scene: { active: ['change', 'qEvent', 'qMethod', 'qReplace', 'observer', 'plugin', 'preference'] },
    },
  ],
};
