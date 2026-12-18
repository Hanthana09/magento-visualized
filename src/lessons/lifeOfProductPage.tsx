// Capstone. Re-verified for this lesson against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/PageCache/etc/varnish6.vcl (GET/HEAD looked up), Framework/App/PageCache/Kernel.php
//   app/code/Magento/UrlRewrite/etc/frontend/di.xml (urlrewrite router sortOrder 20),
//     UrlRewrite/Controller/Router.php (setPathInfo('/' . target path) then Forward)
//   app/code/Magento/Catalog/Controller/Product/View.php::execute (_initProduct, viewHelper->prepareAndRender)
//   app/code/Magento/Catalog/Helper/Product.php::initProduct (catalog_controller_product_init_before,
//     productRepository->getById(id, false, store id), canShow, catalog_controller_product_init_after)
//   app/code/Magento/Catalog/Helper/Product/View.php (addPageLayoutHandles type, id, sku;
//     catalog_controller_product_view)
//   app/code/Magento/Catalog/Model/Product.php::getIdentities (cat_p_<id>),
//     PageCache/Model/Layout/LayoutPlugin.php (X-Magento-Tags)
//     Catalog/Helper/Product.php::canShow (isVisibleInCatalog && isVisibleInSiteVisibility)
//   hyva-themes/magento2-theme-module src/view/frontend/templates/page/js/private-content.phtml (public repo,
//     checked 2026-12-18; outside the pinned Magento version)
//   Earlier lessons cover the routing, layout, EAV, RequireJS and caching details they point to.
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'The whole journey of a product page request, from URL to cached HTML and browser JavaScript',
  text: {
    url: { label: 'GET /basic-tee.html', sub: 'store view: default' },
    cache: { label: 'Varnish / FPC', sub: 'hit → done' },
    rewrite: { label: 'urlrewrite router', sub: 'url_rewrite table' },
    standard: { label: 'standard router', sub: 'catalog/product/view/id/42' },
    controller: { label: 'Product\\View', sub: 'initProduct() → repository' },
    eav: { label: 'Product 42', sub: 'EAV values for store 1' },
    layout: { label: 'Layout handles', sub: 'catalog_product_view_*' },
    html: { label: 'HTML + X-Magento-Tags', sub: 'cat_p_42, …' },
    js: { label: 'Browser JS', sub: 'x-magento-init · sections' },
  },
  edges: [
    ['url', 'cache'],
    ['cache', 'rewrite'],
    ['rewrite', 'standard'],
    ['standard', 'controller'],
    ['controller', 'eav'],
    ['controller', 'layout'],
    ['layout', 'html'],
    ['html', 'cache'],
    ['html', 'js'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    nodes: {
      url: { x: 120, y: 64, w: 200 },
      cache: { x: 370, y: 64, w: 200 },
      rewrite: { x: 620, y: 64, w: 200 },
      standard: { x: 870, y: 64, w: 220 },
      controller: { x: 870, y: 200, w: 220 },
      eav: { x: 870, y: 330, w: 200 },
      layout: { x: 620, y: 200, w: 210 },
      html: { x: 370, y: 200, w: 230 },
      js: { x: 120, y: 200, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 420',
    hideEdges: ['html>cache'],
    nodes: {
      url: { x: 98, y: 36, w: 176, h: 46 },
      cache: { x: 302, y: 36, w: 176, h: 46 },
      rewrite: { x: 302, y: 122, w: 176, h: 46 },
      standard: { x: 98, y: 122, w: 176, h: 46 },
      controller: { x: 98, y: 208, w: 176, h: 46 },
      eav: { x: 302, y: 208, w: 176, h: 46 },
      layout: { x: 98, y: 294, w: 176, h: 46 },
      html: { x: 302, y: 294, w: 176, h: 46 },
      js: { x: 302, y: 380, w: 176, h: 46 },
    },
  },
});

export const lifeOfProductPage: Lesson<FlowState> = {
  id: 'life-of-product-page',
  title: 'Life of a Product Page',
  summary:
    'Capstone: one product page request, followed from the cache through URL rewrites, the controller, EAV and layout to tagged HTML and the JavaScript that personalises it.',
  minutes: 8,
  learn: [
    'Why most product page views never reach PHP',
    'How a friendly URL reaches the product controller',
    'How the product is loaded for the current store view',
    'How layout handles shape the page',
    'How the response is tagged, cached and personalised',
  ],
  ...flow,
  steps: [
    {
      title: 'The most common request',
      kind: 'Concept',
      body: [
        'A product page is the request a store serves most. Following one ties together scopes, routing, EAV, layout, caching and the frontend JavaScript.',
        'The example: `/basic-tee.html`, product 42, in the default store view.',
      ],
      scene: { active: ['url', 'cache', 'rewrite', 'standard', 'controller', 'eav', 'layout', 'html', 'js'] },
    },
    {
      title: 'Cache first',
      kind: 'Concept',
      body: [
        "A GET for a product page is looked up in Varnish (or the built-in full page cache) using the URL and the `X-Magento-Vary` cookie. On a hit the stored HTML is returned and Magento's routing never runs (Caching lesson).",
        'Only on a miss, or after a purge, does the request continue into the application.',
      ],
      scene: { active: ['url', 'cache'], match: 'cache', packet: 'cache' },
      learn: 0,
    },
    {
      title: 'URL rewrite',
      kind: 'Concept',
      body: [
        "On a miss, `Http::launch()` picks the store and the `frontend` area (Scopes, Areas lessons). The **urlrewrite** router (sort order 20) finds `basic-tee.html` for this store in `url_rewrite`, whose target is `catalog/product/view/id/42`.",
        'It rewrites the path and forwards; on the next loop the **standard** router matches it to `Magento\\Catalog\\Controller\\Product\\View` (Request Lifecycle lesson).',
      ],
      scene: { active: ['cache', 'rewrite', 'standard'], packet: 'standard', packetLabel: 'forward' },
      code: {
        file: 'Magento\\UrlRewrite\\Controller\\Router::match() (simplified)',
        lang: 'php',
        snippet: `$request->setPathInfo('/' . $rewriteTargetPath);   // catalog/product/view/id/42
return $this->actionFactory->create(Forward::class);`,
        focus: [1, 2],
      },
      learn: 1,
    },
    {
      title: 'Loading the product',
      kind: 'Code',
      body: [
        "The controller's helper loads the product through `ProductRepository` **for the current store**, so EAV values fall back from store view to default (EAV lesson), and checks it may be shown (enabled and visible in the catalog).",
        'Events before and after let modules adjust the product; `catalog_controller_product_view` fires once the page is prepared.',
      ],
      scene: { active: ['standard', 'controller', 'eav'], packet: 'eav' },
      code: {
        file: 'Magento\\Catalog\\Helper\\Product::initProduct() (simplified)',
        lang: 'php',
        snippet: `$product = $this->productRepository->getById($productId, false, $this->_storeManager->getStore()->getId());
if (!$this->canShow($product)) {
    return false;
}`,
        focus: [1],
      },
      learn: 2,
    },
    {
      title: 'Layout handles',
      kind: 'Code',
      body: [
        'The page gets the handles `default`, `catalog_product_view`, one per product type (`catalog_product_view_type_simple`) and ones for this id and SKU, so a theme can change a single product or a whole type (Layout XML lesson).',
        'Blocks and templates then render the gallery, price box, add-to-cart form and tabs into the page containers.',
      ],
      scene: { active: ['controller', 'layout'], packet: 'layout' },
      code: {
        file: 'Magento\\Catalog\\Helper\\Product\\View::initProductLayout() (excerpt)',
        lang: 'php',
        snippet: `$resultPage->addPageLayoutHandles(['type' => $product->getTypeId()], null, false);
$resultPage->addPageLayoutHandles(['id' => $product->getId(), 'sku' => $urlSafeSku]);`,
        focus: [1, 2],
      },
      learn: 3,
    },
    {
      title: 'Tagged and stored',
      kind: 'Concept',
      body: [
        "Rendering the layout collects every block's identities into `X-Magento-Tags`: `cat_p_42`, its categories, CMS blocks used, and so on. With public cache headers, Varnish stores the page under those tags.",
        'When product 42 is saved, its tags are purged and the next visitor triggers a fresh render (Caching lesson).',
      ],
      scene: { active: ['layout', 'html', 'cache'], packet: 'cache', packetLabel: 'cat_p_42' },
      learn: 4,
    },
    {
      title: 'In the browser',
      kind: 'Concept',
      body: [
        "The HTML is the same for every visitor. RequireJS boots the `x-magento-init` scripts: gallery, swatches, the add-to-cart widget (RequireJS lesson). `customer-data` loads private sections such as `cart` and `customer` from local storage or the server.",
        "The minicart and greeting fill in from those sections, so a fully cached page still feels personal (UI Components lesson).",
      ],
      scene: { active: ['html', 'js'], packet: 'js' },
    },
    {
      title: 'What a Hyvä store changes',
      kind: 'Concept',
      body: [
        'Everything on the server is the same on a Hyvä store: cache, rewrite, controller, EAV, layout handles and tags. What changes is the browser step: Alpine.js components and Tailwind CSS replace RequireJS, Knockout and LESS (Themes lesson).',
        'Private data still comes from the same `customer/section/load` endpoint, called by a small script in Hyvä\'s `private-content.phtml` instead of the Luma `customer-data` module.',
      ],
      scene: { active: ['layout', 'html', 'js'] },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        "**Cache hit** → done. On a miss: **urlrewrite** router → **standard** router → **Product\\View** → product from the **repository** for the store → **layout handles** → **tagged HTML** stored in the cache → **JavaScript** and **private sections** in the browser.",
        "That's the whole course: every part of this page has its own lesson in the sidebar.",
      ],
      scene: { active: ['url', 'cache', 'rewrite', 'standard', 'controller', 'eav', 'layout', 'html', 'js'] },
    },
  ],
};
