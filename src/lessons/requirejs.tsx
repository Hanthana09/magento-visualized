// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/view/frontend/templates/product/view/addtocart.phtml (text/x-magento-init)
//   lib/web/mage/bootstrap.js (setTimeout(mage.apply)), lib/web/mage/apply/main.js (data-mage-init, require([component]), fn(config, el) or jQuery widget),
//     lib/web/mage/apply/scripts.js (x-magento-init parsing, "*" = no element)
//   lib/internal/Magento/Framework/RequireJs/Config.php::getConfig (every requirejs-config.js of modules and
//     theme wrapped in PARTIAL_CONFIG_TEMPLATE and concatenated), getConfigFileRelativePath, getBaseConfig (baseUrl)
//   lib/internal/Magento/Framework/View/Asset/File/FallbackContext.php (path = area/theme/locale)
//   app/code/Magento/RequireJs/Model/FileManager.php::ensureSourceFile (rewritten in developer mode, otherwise
//     only when missing)
//   app/code/Magento/Catalog/view/frontend/requirejs-config.js (map, config.mixins for breadcrumbs)
//   lib/web/mage/requirejs/mixins.js (getMixins from config, applyMixins passes the target through each mixin)
//   app/code/Magento/Catalog/view/frontend/web/js/product/breadcrumbs.js (mixin returning an extended widget)
//   lib/internal/Magento/Framework/App/StaticResource.php (on-demand publishing; 404 in production)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'How a template loads a JavaScript component with RequireJS',
  text: {
    phtml: { label: 'addtocart.phtml', sub: 'x-magento-init JSON' },
    apply: { label: 'mage/apply', sub: 'scans the page' },
    require: { label: 'RequireJS', sub: 'loads AMD modules' },
    config: { label: 'requirejs-config.js', sub: 'merged: map · paths · mixins' },
    file: { label: 'validate-product.js', sub: 'Magento_Catalog/js/…' },
    mixin: { label: 'Mixins', sub: 'wrap the module' },
    init: { label: 'component(config, el)', sub: 'runs on the element' },
    source: { label: 'view/frontend/web/', sub: 'module source' },
    static: { label: 'pub/static/', sub: 'frontend/Magento/luma/en_US' },
  },
  edges: [
    ['phtml', 'apply'],
    ['apply', 'require'],
    ['config', 'require'],
    ['require', 'file'],
    ['file', 'mixin'],
    ['mixin', 'init'],
    ['source', 'static'],
    ['static', 'file'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      phtml: { x: 120, y: 70, w: 200 },
      apply: { x: 370, y: 70, w: 190 },
      require: { x: 620, y: 70, w: 190 },
      config: { x: 870, y: 70, w: 220 },
      init: { x: 120, y: 210, w: 210 },
      mixin: { x: 370, y: 210, w: 190 },
      file: { x: 620, y: 210, w: 210 },
      source: { x: 370, y: 350, w: 200 },
      static: { x: 620, y: 350, w: 230 },
    },
  },
  narrow: {
    viewBox: '0 0 400 430',
    nodes: {
      phtml: { x: 104, y: 36, w: 186, h: 46 },
      apply: { x: 296, y: 36, w: 186, h: 46 },
      config: { x: 104, y: 122, w: 186, h: 50 },
      require: { x: 296, y: 122, w: 186, h: 46 },
      mixin: { x: 104, y: 212, w: 186, h: 46 },
      file: { x: 296, y: 212, w: 186, h: 46 },
      init: { x: 104, y: 302, w: 186, h: 46 },
      static: { x: 296, y: 302, w: 186, h: 50 },
      source: { x: 296, y: 392, w: 186, h: 46 },
    },
  },
});

export const requirejs: Lesson<FlowState> = {
  id: 'requirejs',
  title: 'RequireJS & Static Content',
  summary:
    'How Luma-style pages load JavaScript: templates declare components as JSON, RequireJS loads them as AMD modules from pub/static, and requirejs-config.js lets modules alias or extend each other.',
  minutes: 7,
  learn: [
    'How a template asks for JavaScript',
    'How a module name maps to a file',
    'How requirejs-config.js files are merged',
    'How mixins change a module without replacing it',
    'Where static files come from',
  ],
  ...flow,
  steps: [
    {
      title: 'Declared, then loaded',
      kind: 'Concept',
      body: [
        "On Luma and Blank, JavaScript is a set of **AMD modules** loaded by RequireJS. Templates don't call scripts directly; they declare which component to run, on which element, with which config.",
        "Hyvä themes replace this whole stack; that comes in the themes lesson.",
      ],
      scene: { active: ['phtml', 'apply', 'require', 'init'] },
    },
    {
      title: 'x-magento-init',
      kind: 'Code',
      body: [
        'A `<script type="text/x-magento-init">` block maps CSS selectors to components and their config. The selector `"*"` means "run without an element".',
        'The `data-mage-init` attribute does the same for a single element, with the JSON inside the attribute.',
      ],
      scene: { active: ['phtml'], packet: 'phtml' },
      code: {
        file: 'Magento_Catalog::product/view/addtocart.phtml (excerpt)',
        lang: 'phtml',
        snippet: `<script type="text/x-magento-init">
    {
        "#product_addtocart_form": {
            "Magento_Catalog/js/validate-product": {}
        }
    }
</script>`,
        focus: [3, 4],
      },
      learn: 0,
    },
    {
      title: 'mage/apply',
      kind: 'Code',
      body: [
        "`mage/bootstrap` runs `mage/apply`, which collects every `data-mage-init` and `x-magento-init` entry and `require()`s each component.",
        'If the module returns a function, it is called with `(config, element)`; otherwise the name is treated as a jQuery widget on the element.',
      ],
      scene: { active: ['phtml', 'apply', 'require', 'init'], packet: 'apply' },
      code: {
        file: 'lib/web/mage/apply/main.js init() (simplified)',
        lang: 'js',
        snippet: `require([component], function (fn) {
    if (_.isFunction(fn)) {
        fn = fn.bind(null, config, el);
    } else if ($(el)[component]) {
        fn = $(el)[component].bind($(el), config);
    }
    setTimeout(fn);
});`,
        focus: [1, 3, 5],
      },
    },
    {
      title: 'Names are paths',
      kind: 'Flow',
      body: [
        '`Magento_Catalog/js/validate-product` is a path under RequireJS\'s `baseUrl`, which points at the theme\'s static folder: `pub/static/frontend/Magento/luma/en_US/`. Adding `.js` gives the file.',
        'The `Magento_Catalog/` part maps to that module\'s `view/frontend/web/` (or `view/base/web/`) folder, as resolved through the theme.',
      ],
      scene: { active: ['require', 'file', 'static'], packet: 'file' },
      learn: 1,
    },
    {
      title: 'requirejs-config.js',
      kind: 'Code',
      body: [
        "Every module and theme may ship a `requirejs-config.js`. Magento wraps each in a function that calls `require.config(config)` and concatenates them into one file per area, theme and locale.",
        'In developer mode it is rebuilt on each request, otherwise only when missing. `map` defines short aliases; `paths`, `shim` and `config` work as in plain RequireJS.',
      ],
      scene: { active: ['config', 'require'], packet: 'config' },
      code: {
        file: 'Magento/Catalog/view/frontend/requirejs-config.js (excerpt)',
        lang: 'js',
        snippet: `var config = {
    map: {
        '*': {
            compareList: 'Magento_Catalog/js/list',
            catalogAddToCart: 'Magento_Catalog/js/catalog-add-to-cart'
        }
    }
};`,
        focus: [2, 5],
      },
      learn: 2,
    },
    {
      title: 'Mixins',
      kind: 'Code',
      body: [
        '`config.mixins` lists modules that wrap another module. When the target loads, Magento\'s mixins plugin passes its export through each mixin function and hands the result to whoever required it.',
        'Here Catalog extends the Theme breadcrumbs widget without replacing its file: the JavaScript counterpart of a plugin.',
      ],
      scene: { active: ['config', 'file', 'mixin', 'init'], packet: 'mixin' },
      code: {
        file: 'Magento_Catalog: requirejs-config.js and js/product/breadcrumbs.js (excerpts)',
        lang: 'js',
        snippet: `config: {
    mixins: {
        'Magento_Theme/js/view/breadcrumbs': {
            'Magento_Catalog/js/product/breadcrumbs': true
        }
    }
}
// the mixin receives the original widget and returns an extended one
return function (widget) {
    $.widget('mage.breadcrumbs', widget, { /* ... */ });
    return $.mage.breadcrumbs;
};`,
        focus: [3, 4, 9],
      },
      learn: 3,
    },
    {
      title: 'pub/static',
      kind: 'Flow',
      body: [
        'Browsers never read `app/code` or `vendor`. Files are published to `pub/static/<area>/<theme>/<locale>/` after theme fallback picks the winning copy.',
        'Outside production mode a missing file is published on its first request. In production `setup:static-content:deploy` must write everything ahead of time, or the request gets a 404.',
      ],
      scene: { active: ['source', 'static', 'file'], packet: 'static' },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        'Templates **declare** components (`x-magento-init`, `data-mage-init`), `mage/apply` **requires** them, names resolve to **pub/static** files, and the merged **requirejs-config.js** adds aliases and **mixins**.',
        'Next: UI Components, which are configured the same way at a much larger scale.',
      ],
      scene: { active: ['phtml', 'apply', 'require', 'config', 'file', 'mixin', 'init', 'source', 'static'] },
    },
  ],
};
