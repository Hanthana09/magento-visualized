// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   lib/internal/Magento/Framework/Interception/Interceptor.php::___callPlugins (before → around/original → after,
//     non-null before return replaces arguments, after gets ($subject, $result, ...$arguments))
//   lib/internal/Magento/Framework/Interception/PluginListGenerator.php::inheritPlugins (sortOrder ascending,
//     missing sortOrder = PHP_INT_MIN, disabled dropped, around opens a nested level)
//   lib/internal/Magento/Framework/Interception/Definition/Runtime.php::getMethodList (before/around/after prefixes)
//   lib/internal/Magento/Framework/Interception/ObjectManager/Config/Developer.php::getInstanceType (Type\Interceptor)
//   lib/internal/Magento/Framework/Interception/Code/Generator/Interceptor.php (extends the class; only public,
//     non-static, non-final methods; skips constructor, destructor, __sleep, __wakeup, __clone, _resetState)
//   lib/internal/Magento/Framework/ObjectManager/InterceptableValidator.php (NoninterceptableInterface, e.g. proxies)
//   lib/internal/Magento/Framework/ObjectManager/etc/config.xsd (plugin: name, type, sortOrder, disabled)
//   app/code/Magento/PageCache/etc/frontend/di.xml, Model/App/FrontController/BuiltinPlugin.php::aroundDispatch
// The Vendor\Pricing calculator and its three plugins are an invented example; the order shown is checked in
// scripts/validate.ts against src/playground/pluginChain.ts, a port of the two core methods above.
import type { Lesson, SceneProps } from '../types';
import { Stack, Table, type StackFrame } from '../scene/primitives';

export type PluginScene = {
  /** Call stack, bottom first. */
  frames: string[];
  /** Number of trace rows shown. */
  trace: number;
  /** Highlighted plugin rows in the di.xml table. */
  rows?: string[];
};

const frameText: Record<string, { label: string; sub: string }> = {
  caller: { label: 'Caller', sub: '$calculator->calculate(100)' },
  interceptor: { label: 'Calculator\\Interceptor', sub: '___callPlugins()' },
  discount: { label: 'DiscountPlugin', sub: 'beforeCalculate()' },
  logger: { label: 'LoggerPlugin', sub: 'aroundCalculate()' },
  original: { label: 'Calculator', sub: 'original calculate()' },
  fee: { label: 'FeePlugin', sub: 'afterCalculate()' },
};

const pluginRows = [
  { id: 'discount', cells: ['DiscountPlugin', '10', 'before: −10'] },
  { id: 'logger', cells: ['LoggerPlugin', '20', 'around: proceeds'] },
  { id: 'fee', cells: ['FeePlugin', '30', 'after: +5'] },
];

/** The run in order; checked against the plugin-chain engine by npm run validate. */
export const pluginLessonTrace = [
  { id: 't1', cells: ['1', 'Discount::beforeCalculate(100)', '[90]'] },
  { id: 't2', cells: ['2', 'Logger::aroundCalculate(90)', 'proceed'] },
  { id: 't3', cells: ['3', 'original calculate(90)', '108'] },
  { id: 't4', cells: ['4', 'Fee::afterCalculate(108, 90)', '113'] },
  { id: 't5', cells: ['5', 'Logger returns', '113'] },
];

function PluginSceneView({ state, compact }: SceneProps<PluginScene>) {
  const frames: StackFrame[] = state.frames.map((id, i) => ({
    id,
    ...frameText[id],
    status: i === state.frames.length - 1 ? 'active' : 'idle',
  }));
  const rows = pluginRows.map((r) => ({ ...r, status: state.rows?.includes(r.id) ? ('active' as const) : ('idle' as const) }));
  const trace = pluginLessonTrace
    .slice(0, state.trace)
    .map((r, i) => ({ ...r, status: i === state.trace - 1 ? ('match' as const) : ('idle' as const) }));

  return (
    <svg
      viewBox={compact ? '0 0 400 700' : '0 0 1000 432'}
      className="scene"
      role="img"
      aria-label="Plugin call order and call stack"
    >
      <Table
        x={compact ? 12 : 20}
        y={compact ? 8 : 10}
        title="di.xml: plugins on Vendor\Pricing\Calculator"
        columns={['plugin', 'sortOrder', 'method']}
        widths={compact ? [134, 86, 156] : [150, 90, 170]}
        rows={rows}
      />
      <Table
        x={compact ? 12 : 20}
        y={compact ? 462 : 162}
        title="what ran, in order"
        columns={['#', 'call', 'value']}
        widths={compact ? [30, 262, 84] : [34, 296, 80]}
        rows={trace}
      />
      <Stack
        x={compact ? 60 : 610}
        y={compact ? 432 : 400}
        w={compact ? 280 : 320}
        frameH={compact ? 42 : 46}
        title="call stack"
        frames={frames}
      />
    </svg>
  );
}

const learn = [
  'How a plugin is declared and what Magento generates',
  'What before, around and after methods can change',
  'How sortOrder decides the order',
  'Why an around plugin nests the plugins sorted after it',
  'What plugins cannot intercept',
];

export const plugins: Lesson<PluginScene> = {
  id: 'plugins',
  title: 'Plugins (Interceptors)',
  summary:
    'Wrap any public method of any class without touching it: how plugins are declared, generated, ordered and run.',
  minutes: 9,
  learn,
  Scene: PluginSceneView,
  // Plugin rows share ids with their stack frames.
  nodeIds: [...new Set([...Object.keys(frameText), ...pluginRows.map((r) => r.id)])],
  refs: (s) => [...s.frames, ...(s.rows ?? [])],
  steps: [
    {
      title: 'Wrap a method you don\'t own',
      kind: 'Concept',
      body: [
        'A **plugin** changes what a public method receives or returns, or wraps the whole call, without editing or replacing the class. Several modules can plug into the same method.',
        'Our example: `Vendor\\Pricing\\Calculator::calculate($amount)` returns `$amount × 1.2`, and three plugins are declared on it. The code is invented; the order it runs in is Magento\'s.',
      ],
      scene: { frames: ['caller'], trace: 0, rows: ['discount', 'logger', 'fee'] },
    },
    {
      title: 'Declaring a plugin',
      kind: 'Code',
      body: [
        'A `<plugin>` goes inside a `<type>` in `di.xml`, with a unique `name`, the plugin class, and optional `sortOrder` and `disabled`. Declaring it on an interface applies it to every implementation.',
        'Magento finds the plugin\'s methods by prefix: `before`, `around` or `after` plus the method name. This real one wraps the front controller for the built-in page cache.',
      ],
      scene: { frames: ['caller'], trace: 0, rows: ['discount', 'logger', 'fee'] },
      code: {
        file: 'Magento/PageCache/etc/frontend/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<type name="Magento\\Framework\\App\\FrontControllerInterface">
    <plugin name="front-controller-builtin-cache"
            type="Magento\\PageCache\\Model\\App\\FrontController\\BuiltinPlugin"/>
</type>`,
        focus: [1, 2, 3],
      },
      learn: 0,
    },
    {
      title: 'The Interceptor',
      kind: 'Code',
      body: [
        'When a type has plugins, the ObjectManager hands out a generated subclass, `Calculator\\Interceptor`, instead. It overrides each public method to run the plugin chain.',
        'Callers never notice: they type-hint `Calculator` and receive an instance of it.',
      ],
      scene: { frames: ['caller', 'interceptor'], trace: 0 },
      code: {
        file: 'Interception\\ObjectManager\\Config\\Developer::getInstanceType() (excerpt)',
        lang: 'php',
        snippet: `if ($this->interceptionConfig && $this->interceptionConfig->hasPlugins($type)
    && $this->interceptableValidator->validate($type)
) {
    return $type . '\\\\Interceptor';
}`,
        focus: [1, 4],
      },
    },
    {
      title: 'before: change the arguments',
      kind: 'Code',
      body: [
        'Plugins are sorted by `sortOrder`, so `DiscountPlugin` (10) goes first. A `before` method receives the subject and the arguments.',
        'Returning `null` keeps the arguments; returning an array replaces them. Here 100 becomes 90.',
      ],
      scene: { frames: ['caller', 'interceptor', 'discount'], trace: 1, rows: ['discount'] },
      code: {
        file: 'DiscountPlugin (example)',
        lang: 'php',
        snippet: `public function beforeCalculate(Calculator $subject, float $amount): array
{
    return [$amount - 10];
}`,
        focus: [3],
      },
      learn: 1,
    },
    {
      title: 'around: wrap the call',
      kind: 'Code',
      body: [
        'An `around` method gets a `$proceed` callable. Calling it continues the chain; not calling it skips the original method **and every plugin nested inside**.',
        'The page cache plugin uses exactly that: on a cache hit it returns the stored page and never calls `$proceed`.',
      ],
      scene: { frames: ['caller', 'interceptor', 'logger'], trace: 2, rows: ['logger'] },
      code: {
        file: 'BuiltinPlugin::aroundDispatch() (simplified)',
        lang: 'php',
        snippet: `public function aroundDispatch($subject, \\Closure $proceed, $request)
{
    $result = $this->kernel->load();
    if ($result === false) {
        $result = $proceed($request);
        // ...store it in the cache
    }
    return $result;
}`,
        focus: [3, 5],
      },
    },
    {
      title: 'The original runs',
      kind: 'Flow',
      body: [
        'Inside `LoggerPlugin`\'s `$proceed` the interceptor runs the next level, and with no more plugins there it calls the original method: 90 × 1.2 = 108.',
        'Order is `sortOrder` ascending. A plugin without `sortOrder` counts as the lowest possible value, so it runs first; ties keep the order in which the config was merged.',
      ],
      stat: { value: '108', label: 'original calculate(90)' },
      scene: { frames: ['caller', 'interceptor', 'logger', 'original'], trace: 3 },
      learn: 2,
    },
    {
      title: 'after: change the result',
      kind: 'Code',
      body: [
        '`FeePlugin` (30) is sorted after the around plugin, so its `after` runs **inside** `LoggerPlugin`\'s `$proceed`, before Logger sees the result. An `after` method gets the result plus the arguments, and returns the new result: 113.',
        'Each `around` opens a new level: before and after methods of plugins sorted after it run inside it.',
      ],
      scene: { frames: ['caller', 'interceptor', 'logger', 'fee'], trace: 4, rows: ['fee'] },
      code: {
        file: 'FeePlugin (example)',
        lang: 'php',
        snippet: `public function afterCalculate(Calculator $subject, float $result, float $amount): float
{
    return $result + 5;
}`,
        focus: [1, 3],
      },
      learn: 3,
    },
    {
      title: 'What plugins can\'t touch',
      kind: 'Concept',
      body: [
        'The interceptor **extends** the class and only overrides public methods that are not `static` or `final`, skipping `__construct` and a few magic methods. So: no plugins on final classes, final or static methods, protected or private methods, or constructors.',
        'Proxies are not intercepted either (they implement `NoninterceptableInterface`). When a method is off-limits, look for an event or a preference instead.',
      ],
      scene: { frames: ['caller'], trace: 5 },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Discount.before → Logger.around ( original → Fee.after ) → result.** Sort by `sortOrder`; each `around` nests the plugins sorted after it.',
        'Change the plugins and watch the order in the **Playground** tab.',
      ],
      scene: { frames: ['caller'], trace: 5, rows: ['discount', 'logger', 'fee'] },
    },
  ],
};
