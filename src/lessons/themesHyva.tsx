// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/design/frontend/Magento/luma/theme.xml (<parent>Magento/blank</parent>), registration.php
//     (ComponentRegistrar::THEME, 'frontend/Magento/luma'), app/design/frontend/Magento/blank/theme.xml (no parent)
//   lib/internal/Magento/Framework/View/DesignInterface.php (XML_PATH_THEME_ID = 'design/theme/theme_id')
//   lib/internal/Magento/Framework/View/Design/Fallback/RulePool.php (createTemplateFileRule, createViewFileRule),
//     Fallback/Rule/Theme.php (current theme, then each parent)
//   lib/internal/Magento/Framework/View/Layout/File/Collector/Aggregated.php (module layout files + each theme's
//     files added; layout/override/base and override/theme replace), app/etc/di.xml (override subDirs)
//   app/code/Magento/Theme/view/frontend/layout/default.xml (the require.js block)
//   app/design/frontend/Magento/blank/web/css/styles-m.less, styles-l.less (//@magento_import 'source/_extend.less')
//   app/code/Magento/Backend/etc/adminhtml/menu.xml, Theme/etc/adminhtml/menu.xml (Content > Design > Configuration)
// Verified against Hyvä public repositories (github.com/hyva-themes, OSL-3.0, checked 2026-12-18):
//   magento2-default-theme: theme.xml (no parent), registration.php ('frontend/Hyva/default'),
//     web/tailwind/package.json (tailwindcss 4, build to web/css/styles.css),
//     Magento_Catalog/templates/product/view/quantity.phtml (x-data="initQtyField", @input)
//   magento2-theme-module: view/frontend/layout/default_hyva.xml (Alpine.js script blocks)
//   magento2-base-layout-reset: README (core base layout regenerated without block declarations)
//   magento2-compat-module-fallback, magento2-luma-checkout, magento2-theme-fallback: README
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Theme inheritance and file fallback, Luma compared with Hyvä',
  text: {
    store: { label: 'Store view', sub: 'design/theme/theme_id' },
    custom: { label: 'Vendor/custom', sub: 'your theme' },
    luma: { label: 'Magento/luma', sub: 'parent: Magento/blank' },
    blank: { label: 'Magento/blank', sub: 'no parent' },
    module: { label: 'Magento_Catalog', sub: 'view/frontend · view/base' },
    lib: { label: 'lib/web', sub: 'static files only' },
    hyva: { label: 'Hyva/default', sub: 'no parent' },
    reset: { label: 'Base layout reset', sub: 'core layout, no blocks' },
    alpine: { label: 'Alpine.js', sub: 'x-data components' },
    tailwind: { label: 'Tailwind CSS', sub: 'npm build → styles.css' },
  },
  edges: [
    ['store', 'custom'],
    ['store', 'hyva'],
    ['custom', 'luma'],
    ['luma', 'blank'],
    ['blank', 'module'],
    ['module', 'lib'],
    ['hyva', 'reset'],
    ['hyva', 'alpine'],
    ['hyva', 'tailwind'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: {
      lumaStack: { x: 14, y: 92, w: 480, h: 300, label: 'Luma: RequireJS · Knockout · LESS' },
      hyvaStack: { x: 510, y: 92, w: 480, h: 300, label: 'Hyvä: Alpine.js · Tailwind' },
    },
    nodes: {
      store: { x: 500, y: 44, w: 210 },
      custom: { x: 140, y: 150, w: 200 },
      luma: { x: 140, y: 245, w: 200 },
      blank: { x: 140, y: 340, w: 200 },
      module: { x: 375, y: 340, w: 200 },
      lib: { x: 375, y: 245, w: 180 },
      hyva: { x: 640, y: 150, w: 200 },
      reset: { x: 640, y: 300, w: 210 },
      alpine: { x: 870, y: 150, w: 190 },
      tailwind: { x: 870, y: 300, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 470',
    hideEdges: ['hyva>alpine', 'hyva>tailwind'],
    groups: {
      lumaStack: { x: 6, y: 74, w: 196, h: 390, label: 'Luma' },
      hyvaStack: { x: 206, y: 74, w: 188, h: 310, label: 'Hyvä' },
    },
    nodes: {
      store: { x: 200, y: 34, w: 200, h: 44 },
      custom: { x: 104, y: 120, w: 180, h: 46 },
      luma: { x: 104, y: 200, w: 180, h: 46 },
      blank: { x: 104, y: 280, w: 180, h: 46 },
      module: { x: 104, y: 360, w: 180, h: 46 },
      lib: { x: 104, y: 432, w: 180, h: 40 },
      hyva: { x: 300, y: 120, w: 172, h: 46 },
      reset: { x: 300, y: 200, w: 172, h: 46 },
      alpine: { x: 300, y: 280, w: 172, h: 46 },
      tailwind: { x: 300, y: 352, w: 172, h: 46 },
    },
  },
});

export const themesHyva: Lesson<FlowState> = {
  id: 'themes-hyva',
  title: 'Theme Fallback & Hyvä',
  summary:
    'How a store view picks a theme, how files fall back through parent themes to modules, and what the Hyvä theme replaces on the frontend while keeping the same backend.',
  minutes: 8,
  learn: [
    'How a store view picks its theme',
    'How theme inheritance and file fallback work',
    'How to override a template, a layout or a static file',
    'What Hyvä replaces and what it keeps',
    'The trade-offs of Hyvä compared with Luma',
  ],
  ...flow,
  steps: [
    {
      title: 'Themes are folders',
      kind: 'Concept',
      body: [
        "A theme is a registered folder of templates, layout XML, CSS and JS that sits between the modules and the browser. Most of a storefront's look comes from it.",
        'Two families matter today: **Luma** (core, built on RequireJS and Knockout) and **Hyvä** (a separate open-source theme built on Alpine.js and Tailwind).',
      ],
      scene: { active: ['store', 'luma', 'hyva'], groups: ['lumaStack', 'hyvaStack'] },
    },
    {
      title: 'Declaring and assigning',
      kind: 'Code',
      body: [
        "`registration.php` registers the theme as `frontend/<Vendor>/<name>`; `theme.xml` names its parent. Luma's parent is Blank, and Blank has none.",
        'Each store view (or website, or default scope) picks a theme in Content > Design > Configuration, stored as `design/theme/theme_id`.',
      ],
      scene: { active: ['store', 'custom', 'luma', 'blank'], groups: ['lumaStack'] },
      code: {
        file: 'app/design/frontend/Magento/luma: registration.php and theme.xml (excerpts)',
        lang: 'xml',
        snippet: `ComponentRegistrar::register(ComponentRegistrar::THEME, 'frontend/Magento/luma', __DIR__);

<theme xsi:noNamespaceSchemaLocation="urn:magento:framework:Config/etc/theme.xsd">
    <title>Magento Luma</title>
    <parent>Magento/blank</parent>
</theme>`,
        focus: [1, 5],
      },
      learn: 0,
    },
    {
      title: 'Fallback',
      kind: 'Code',
      body: [
        'To find `Magento_Catalog::product/view/addtocart.phtml`, Magento checks `<theme>/Magento_Catalog/templates/` in the current theme, then in each parent, then the module\'s `view/frontend/templates/`, then `view/base/templates/`. The first hit wins.',
        'Static files (CSS, JS, images) follow the same walk, with `lib/web` as the last stop for library files.',
      ],
      scene: { active: ['custom', 'luma', 'blank', 'module', 'lib'], groups: ['lumaStack'], packet: 'luma' },
      code: {
        file: 'Magento\\Framework\\View\\Design\\Fallback\\RulePool::createTemplateFileRule() (simplified)',
        lang: 'php',
        snippet: `// for the current theme, then each parent theme:
"<theme_dir>/<module_name>/templates",
// then the module itself:
"<module_dir>/view/<area>/templates",
"<module_dir>/view/base/templates",`,
        focus: [2, 4],
      },
      learn: 1,
    },
    {
      title: 'Overriding',
      kind: 'Code',
      body: [
        'Override a template or static file by copying it to the same relative path in your theme. Layout XML works differently: theme files are **added** to the module\'s, so you change only what you reference.',
        "To replace a module's layout file outright, put it under `layout/override/base/` (or `override/theme/<Vendor>/<theme>/` for a parent theme's file).",
      ],
      scene: { active: ['custom', 'module'], groups: ['lumaStack'], match: 'custom' },
      code: {
        file: 'app/design/frontend/Vendor/custom/ (example)',
        lang: 'js',
        snippet: `Magento_Catalog/templates/product/view/addtocart.phtml   // replaces the module template
Magento_Catalog/layout/catalog_product_view.xml          // merged with the module's file
Magento_Catalog/layout/override/base/catalog_product_view.xml  // replaces it
Magento_Catalog/web/js/gallery.js                        // replaces a static file
web/css/source/_extend.less                              // Luma/Blank style hook`,
        focus: [1, 2, 3],
      },
      learn: 2,
    },
    {
      title: "Luma's frontend stack",
      kind: 'Flow',
      body: [
        'Everything from the last three lessons belongs to the Luma family: LESS compiled to CSS, RequireJS loading AMD modules, jQuery UI widgets, and Knockout UI components for the minicart and checkout.',
        "It's flexible, but a typical page loads many separate JavaScript modules and a large compiled stylesheet.",
      ],
      scene: { active: ['luma', 'blank', 'module', 'lib'], groups: ['lumaStack'] },
    },
    {
      title: 'Hyvä',
      kind: 'Code',
      body: [
        '`Hyva/default` has **no parent**. Its base-layout-reset module regenerates core layout files without their block declarations, so Luma blocks (including the `require.js` loader) never appear, and the theme declares its own blocks and templates.',
        'Templates use Alpine.js for behaviour and Tailwind utility classes for styling, built with npm into one stylesheet.',
      ],
      scene: { active: ['store', 'hyva', 'reset', 'alpine', 'tailwind'], groups: ['hyvaStack'] },
      code: {
        file: 'Hyva/default: Magento_Catalog/templates/product/view/quantity.phtml (simplified)',
        lang: 'phtml',
        snippet: `<script>
    function initQtyField() {
        return { qty: <?= $defaultQty ?>, onInput() { /* ... */ } };
    }
</script>
<input x-data="initQtyField" @input="onInput" name="qty"
       class="form-input px-2 py-2 w-20 text-center" />`,
        focus: [6, 7],
      },
      learn: 3,
    },
    {
      title: 'Trade-offs',
      kind: 'Concept',
      body: [
        "Hyvä keeps Magento's PHP side: controllers, layout XML, blocks, view models, the theme fallback you just saw. What it drops is Luma's JavaScript and CSS, so an extension's RequireJS and Knockout frontend needs a Hyvä compatibility module.",
        "Hyvä publishes fallback modules for the gaps, such as using the Luma checkout on a Hyvä store. The default theme's repository is licensed under OSL-3.0.",
      ],
      scene: { active: ['hyva', 'reset', 'module'], groups: ['hyvaStack', 'lumaStack'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        'A store view picks a **theme**; files fall back through **parent themes** to the **module** (and `lib/web`); layout is **merged**, templates and static files are **replaced**. **Hyvä** keeps the PHP side but swaps Luma\'s RequireJS, Knockout and LESS for Alpine.js and Tailwind.',
        'That completes the frontend chapter. Next: platform services such as scopes, indexers and caching.',
      ],
      scene: {
        active: ['store', 'custom', 'luma', 'blank', 'module', 'lib', 'hyva', 'reset', 'alpine', 'tailwind'],
        groups: ['lumaStack', 'hyvaStack'],
      },
    },
  ],
};
