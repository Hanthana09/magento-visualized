// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/view/adminhtml/layout/customer_index_index.xml (<uiComponent name="customer_listing"/>)
//   app/code/Magento/Customer/view/adminhtml/ui_component/customer_listing.xml (dataSource, columns, column)
//   app/code/Magento/Ui/view/base/ui_component/etc/definition.xml (listing, columns, column: class + component)
//   app/code/Magento/Ui/TemplateEngine/Xhtml/Result.php (wraps config in x-magento-init "*" → Magento_Ui/js/core/app)
//   app/code/Magento/Ui/etc/di.xml (uiComponentAggregatedCollector: ui_component files of all modules and themes)
//   app/code/Magento/Checkout/view/frontend/layout/default.xml (minicart block, jsLayout argument)
//   app/code/Magento/Checkout/view/frontend/templates/cart/minicart.phtml (scope binding, getJsLayout in x-magento-init)
//   app/code/Magento/Checkout/view/frontend/web/js/view/minicart.js (uiComponent.extend),
//     web/template/minicart/content.html
//   app/code/Magento/Ui/view/base/web/js/core/app.js, core/renderer/layout.js (require component, new Constr,
//     registry.set), lib/knockout/bindings/scope.js (registry.get, applyBindingsToDescendants),
//     lib/knockout/template/loader.js::formatPath ('<Module>/x' → '<Module>/template/x.html')
//   app/code/Magento/Customer/view/frontend/web/js/customer-data.js (localStorage, customer/section/load)
//   app/code/Magento/Ui/view/base/requirejs-config.js (uiComponent, uiElement, uiRegistry, uiLayout aliases)
//   lib/internal/Magento/Framework/View/Layout/Reader/Block.php (block arguments merged with array_replace_recursive)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'From UI component configuration to Knockout-rendered components',
  text: {
    xml: { label: 'customer_listing.xml', sub: 'ui_component XML' },
    def: { label: 'definition.xml', sub: 'defaults per element' },
    php: { label: 'PHP components', sub: 'config + data' },
    jsLayout: { label: 'jsLayout', sub: 'block argument' },
    json: { label: 'JSON config', sub: 'x-magento-init' },
    app: { label: 'Magento_Ui/js/core/app', sub: 'creates components' },
    component: { label: 'minicart.js', sub: 'uiComponent.extend' },
    registry: { label: 'uiRegistry', sub: 'components by name' },
    ko: { label: 'Knockout template', sub: 'minicart/content.html' },
    dom: { label: 'scope binding', sub: "data-bind=\"scope: '…'\"" },
  },
  edges: [
    ['xml', 'php'],
    ['def', 'php'],
    ['php', 'json'],
    ['jsLayout', 'json'],
    ['json', 'app'],
    ['app', 'component'],
    ['component', 'registry'],
    ['component', 'ko'],
    ['registry', 'dom'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    groups: {
      admin: { x: 14, y: 24, w: 474, h: 200, label: 'admin: ui_component XML' },
      storefront: { x: 14, y: 286, w: 222, h: 96, label: 'storefront: layout XML' },
    },
    nodes: {
      xml: { x: 125, y: 80, w: 200 },
      def: { x: 125, y: 180, w: 200 },
      php: { x: 375, y: 130, w: 190 },
      jsLayout: { x: 125, y: 340, w: 190 },
      json: { x: 375, y: 340, w: 190 },
      app: { x: 625, y: 340, w: 220 },
      component: { x: 625, y: 210, w: 200 },
      registry: { x: 875, y: 210, w: 190 },
      ko: { x: 875, y: 340, w: 200 },
      dom: { x: 875, y: 80, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 540',
    groups: {
      admin: { x: 6, y: 6, w: 388, h: 172, label: 'admin' },
      storefront: { x: 6, y: 196, w: 196, h: 70, label: 'storefront' },
    },
    nodes: {
      xml: { x: 104, y: 60, w: 186, h: 44 },
      def: { x: 296, y: 60, w: 186, h: 44 },
      php: { x: 200, y: 138, w: 190, h: 44 },
      jsLayout: { x: 104, y: 240, w: 160, h: 40 },
      json: { x: 296, y: 240, w: 170, h: 46 },
      component: { x: 100, y: 328, w: 168, h: 46 },
      app: { x: 296, y: 328, w: 180, h: 46 },
      registry: { x: 104, y: 414, w: 186, h: 46 },
      ko: { x: 296, y: 414, w: 186, h: 46 },
      dom: { x: 104, y: 500, w: 186, h: 46 },
    },
  },
});

export const uiComponents: Lesson<FlowState> = {
  id: 'ui-components',
  title: 'UI Components & Knockout',
  summary:
    'How admin grids, forms, the minicart and checkout are built: configuration in XML becomes JSON, Magento_Ui turns it into JavaScript components, and Knockout templates render them.',
  minutes: 8,
  learn: [
    'What a UI component is',
    'The two places their configuration comes from',
    'How Magento_Ui/js/core/app creates components',
    'How Knockout templates bind to a component',
    'How to customise an existing component',
  ],
  ...flow,
  steps: [
    {
      title: 'Configured components',
      kind: 'Concept',
      body: [
        'A **UI component** is a JavaScript object (built on `uiElement` and Knockout observables) whose configuration comes from the server as JSON, plus a Knockout HTML template.',
        'Admin grids and forms, the minicart and the whole Luma checkout are trees of them.',
      ],
      scene: { active: ['json', 'app', 'component', 'ko'] },
      learn: 0,
    },
    {
      title: 'ui_component XML',
      kind: 'Code',
      body: [
        'In the admin, a layout file places `<uiComponent name="customer_listing"/>`, and `view/adminhtml/ui_component/customer_listing.xml` describes the grid: a data source, toolbar, columns.',
        'Files with the same name from every module and the theme are merged, so other modules can add columns.',
      ],
      scene: { active: ['xml', 'php'], groups: ['admin'] },
      code: {
        file: 'Magento/Customer/view/adminhtml/ui_component/customer_listing.xml (excerpt)',
        lang: 'xml',
        snippet: `<listing xsi:noNamespaceSchemaLocation="urn:magento:module:Magento_Ui:etc/ui_configuration.xsd">
    <dataSource name="customer_listing_data_source" component="Magento_Ui/js/grid/provider">
        <dataProvider class="Magento\\Customer\\Ui\\Component\\DataProvider" name="customer_listing_data_source"/>
    </dataSource>
    <columns name="customer_columns" class="Magento\\Customer\\Ui\\Component\\Listing\\Columns">
        <column name="email" sortOrder="40">`,
        focus: [2, 5, 6],
      },
    },
    {
      title: 'Defaults and JSON',
      kind: 'Code',
      body: [
        '`definition.xml` gives every element name a default PHP class and JS component: a `<column>` is `Listing\\Columns\\Column` on the server and `Magento_Ui/js/grid/columns/column` in the browser.',
        'The PHP classes prepare config and data, and the result is printed as JSON for `Magento_Ui/js/core/app`.',
      ],
      scene: { active: ['def', 'php', 'json'], groups: ['admin'], packet: 'json' },
      code: {
        file: 'Magento/Ui/view/base/ui_component/etc/definition.xml (excerpt)',
        lang: 'xml',
        snippet: `<listing sorting="true" class="Magento\\Ui\\Component\\Listing" component="uiComponent">
<columns class="Magento\\Ui\\Component\\Listing\\Columns" component="Magento_Ui/js/grid/listing">
<column class="Magento\\Ui\\Component\\Listing\\Columns\\Column" component="Magento_Ui/js/grid/columns/column">`,
        focus: [3],
      },
    },
    {
      title: 'jsLayout on the storefront',
      kind: 'Code',
      body: [
        'The storefront usually skips ui_component files. A block gets a `jsLayout` argument in layout XML, a nested array of components, and its template prints it into `x-magento-init` for the same `core/app`.',
        'This is how the minicart, and the much larger checkout, are configured.',
      ],
      scene: { active: ['jsLayout', 'json', 'app'], groups: ['storefront'], packet: 'json' },
      code: {
        file: 'Magento/Checkout: layout/default.xml and cart/minicart.phtml (simplified)',
        lang: 'xml',
        snippet: `<argument name="jsLayout" xsi:type="array">
    <item name="components" xsi:type="array">
        <item name="minicart_content" xsi:type="array">
            <item name="component" xsi:type="string">Magento_Checkout/js/view/minicart</item>
<!-- minicart.phtml -->
"[data-block='minicart']": {
    "Magento_Ui/js/core/app": <?= $block->getJsLayout() ?>
}`,
        focus: [3, 4, 7],
      },
      learn: 1,
    },
    {
      title: 'core/app builds the tree',
      kind: 'Code',
      body: [
        '`core/app` hands the components to the layout renderer. For each node it `require()`s the `component` module, creates it with its config, and registers it in **uiRegistry** under its name; children follow.',
        'Components find each other through the registry by name rather than by reference.',
      ],
      scene: { active: ['json', 'app', 'component', 'registry'], packet: 'app' },
      code: {
        file: 'Magento_Ui/js/core/renderer/layout.js initComponent() (excerpt)',
        lang: 'js',
        snippet: `function initComponent(node, Constr) {
    var component = new Constr(_.omit(node, 'children'));
    // ...
    registry.set(node.name, component);
}`,
        focus: [2, 4],
      },
      learn: 2,
    },
    {
      title: 'The component',
      kind: 'Code',
      body: [
        '`uiComponent` is an alias for `Magento_Ui/js/lib/core/collection`, an element that can hold children. A component extends it with `defaults` and methods; its config overrides the defaults.',
        'The minicart reads the cart from `customerData`, which caches customer sections in local storage and reloads them from `customer/section/load`.',
      ],
      scene: { active: ['component'] },
      code: {
        file: 'Magento_Checkout/js/view/minicart.js (simplified)',
        lang: 'js',
        snippet: `define(['uiComponent', 'Magento_Customer/js/customer-data', /* ... */], function (Component, customerData) {
    return Component.extend({
        initialize: function () {
            var cartData = customerData.get('cart');
            // ...
        },
        getCartParam: function (name) { /* ... */ }
    });
});`,
        focus: [1, 2],
      },
    },
    {
      title: 'Templates and scope',
      kind: 'Code',
      body: [
        '`data-bind="scope: \'minicart_content\'"` looks the component up in the registry and binds the HTML inside to it. `getTemplate()` then renders the component\'s Knockout template.',
        '`Magento_Checkout/minicart/content` resolves to `Magento_Checkout/template/minicart/content.html` in the module\'s `web/` folder.',
      ],
      scene: { active: ['registry', 'dom', 'component', 'ko'], packet: 'dom' },
      code: {
        file: 'Magento_Checkout::cart/minicart.phtml (excerpt)',
        lang: 'phtml',
        snippet: `<div id="minicart-content-wrapper" data-bind="scope: 'minicart_content'">
    <!-- ko template: getTemplate() --><!-- /ko -->
</div>`,
        focus: [1, 2],
      },
      learn: 3,
    },
    {
      title: 'Customising',
      kind: 'Concept',
      body: [
        'Change config, not core files: a layout file for the same handle can reference the block and add or override `jsLayout` items by name (arguments are merged recursively), and a `ui_component` file with the same name merges into the grid or form.',
        'To change behaviour, swap the `component` path for your own module that extends the original, or add a RequireJS mixin.',
      ],
      scene: { active: ['xml', 'jsLayout', 'component'], groups: ['admin', 'storefront'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**ui_component XML** (admin) or **jsLayout** (storefront) → **JSON** in x-magento-init → **core/app** creates components and registers them in **uiRegistry** → **scope** bindings render their **Knockout templates**.',
        'Next: which file wins when themes override all of this, and how Hyvä replaces it.',
      ],
      scene: {
        active: ['xml', 'def', 'php', 'jsLayout', 'json', 'app', 'component', 'registry', 'ko', 'dom'],
        groups: ['admin', 'storefront'],
      },
    },
  ],
};
