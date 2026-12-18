// Capstone. Re-verified for this lesson against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/view/frontend/web/js/catalog-add-to-cart.js (ajaxSubmit: $.ajax to the form action)
//   lib/internal/Magento/Framework/App/PageCache/Kernel.php (only GET and HEAD are cached),
//     app/code/Magento/PageCache/etc/varnish6.vcl (non-GET/HEAD → pass)
//   app/code/Magento/Checkout/Controller/Cart/Add.php::execute (form key, _initProduct, cart->addProduct,
//     cart->save, checkout_cart_add_product_complete, JSON for AJAX requests)
//   app/code/Magento/Checkout/Model/Cart.php (addProduct → quote->addProduct, checkout_cart_product_add_after;
//     save: setCollectShippingRates, collectTotals, quoteRepository->save, checkout_cart_save_after)
//   app/code/Magento/Quote/Model/Quote.php::addProduct (type instance prepareForCartAdvanced, item processor,
//     sales_quote_product_add_after)
//   app/code/Magento/Checkout/etc/frontend/sections.xml (checkout/cart/add → cart, directory-data)
//   app/code/Magento/Customer/view/frontend/web/js/customer-data.js (ajaxComplete → getAffectedSections →
//     reload via customer/section/load)
//   Earlier lessons cover the routing, plugin, event and totals details they point to.
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'The whole journey of an add-to-cart click, from the browser to the database and back',
  text: {
    button: { label: 'Add to Cart click', sub: 'catalog-add-to-cart.js' },
    entry: { label: 'pub/index.php', sub: 'POST · no page cache' },
    router: { label: 'standard router', sub: 'checkout/cart/add' },
    controller: { label: 'Cart\\Add', sub: 'form key · load product' },
    quote: { label: 'Quote::addProduct()', sub: 'type instance → quote item' },
    totals: { label: 'collectTotals()', sub: 'subtotal … grand_total' },
    db: { label: 'QuoteRepository::save', sub: 'quote · quote_item · address' },
    json: { label: 'JSON response', sub: '{} or backUrl' },
    sections: { label: 'customer-data', sub: 'reload "cart" section' },
    minicart: { label: 'Minicart', sub: 'Knockout re-renders' },
  },
  edges: [
    ['button', 'entry'],
    ['entry', 'router'],
    ['router', 'controller'],
    ['controller', 'quote'],
    ['quote', 'totals'],
    ['totals', 'db'],
    ['db', 'json'],
    ['json', 'sections'],
    ['sections', 'minicart'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: {
      browser: { x: 20, y: 16, w: 220, h: 372, label: 'browser' },
      server: { x: 270, y: 16, w: 710, h: 372, label: 'Magento' },
    },
    nodes: {
      button: { x: 130, y: 76, w: 190 },
      sections: { x: 130, y: 220, w: 190 },
      minicart: { x: 130, y: 330, w: 190 },
      entry: { x: 400, y: 76, w: 210 },
      router: { x: 640, y: 76, w: 210 },
      controller: { x: 865, y: 76, w: 200 },
      quote: { x: 865, y: 200, w: 200 },
      totals: { x: 640, y: 200, w: 210 },
      db: { x: 640, y: 330, w: 220 },
      json: { x: 400, y: 330, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 500',
    groups: {
      browser: { x: 6, y: 6, w: 388, h: 70, label: 'browser' },
      server: { x: 6, y: 92, w: 388, h: 300, label: 'Magento' },
      browser2: { x: 6, y: 408, w: 388, h: 86, label: 'browser' },
    },
    nodes: {
      button: { x: 200, y: 46, w: 200, h: 40 },
      entry: { x: 98, y: 134, w: 176, h: 44 },
      router: { x: 302, y: 134, w: 176, h: 44 },
      controller: { x: 302, y: 204, w: 176, h: 44 },
      quote: { x: 98, y: 204, w: 176, h: 44 },
      totals: { x: 98, y: 274, w: 176, h: 44 },
      db: { x: 302, y: 274, w: 176, h: 44 },
      json: { x: 302, y: 350, w: 176, h: 44 },
      sections: { x: 302, y: 454, w: 176, h: 44 },
      minicart: { x: 98, y: 454, w: 176, h: 44 },
    },
  },
});

export const lifeOfAddToCart: Lesson<FlowState> = {
  id: 'life-of-add-to-cart',
  title: 'Life of an Add-to-Cart',
  summary:
    'Capstone: one click on Add to Cart, followed through routing, the controller, the quote, totals collectors, the database and back to the minicart, tying the earlier lessons together.',
  minutes: 8,
  learn: [
    'How the click becomes a POST that skips the page cache',
    'How routing reaches the Add controller',
    'How a product becomes a quote item',
    'How saving the cart recalculates totals and persists the quote',
    'How the minicart learns about the change',
  ],
  ...flow,
  steps: [
    {
      title: 'One click, the whole stack',
      kind: 'Concept',
      body: [
        "A customer clicks **Add to Cart** on a product page. Over the next few hundred milliseconds that click touches routing, DI, events, EAV, the quote, totals collectors, the database and private content.",
        'This lesson follows it end to end, pointing back to the lessons that explain each part.',
      ],
      scene: { active: ['button', 'entry', 'router', 'controller', 'quote', 'totals', 'db', 'json', 'sections', 'minicart'], groups: ['browser', 'server', 'browser2'] },
    },
    {
      title: 'An AJAX POST',
      kind: 'Code',
      body: [
        "On Luma the form is taken over by the `catalogAddToCart` widget, started through `x-magento-init` (RequireJS lesson). It posts the form, with its hidden `form_key`, by AJAX to `checkout/cart/add`.",
        'Being a POST, it is never served from the full page cache: Varnish passes it through and the built-in cache only handles GET and HEAD (Caching lesson).',
      ],
      scene: { active: ['button', 'entry'], groups: ['browser', 'server'], packet: 'entry', packetLabel: 'POST' },
      code: {
        file: 'Magento_Catalog/js/catalog-add-to-cart.js (simplified)',
        lang: 'js',
        snippet: `ajaxSubmit: function (form) {
    $.ajax({
        url: form.prop('action'),      // …/checkout/cart/add/uenc/…/product/42/
        data: new FormData(form[0]),
        type: 'post',`,
        focus: [3],
      },
      learn: 0,
    },
    {
      title: 'Routing',
      kind: 'Concept',
      body: [
        '`Http::launch()` sets the `frontend` area and the front controller asks the routers in turn (Request Lifecycle lesson). The URL-rewrite router finds no rewrite; the **standard** router maps front name `checkout`, controller `cart`, action `add` to `Magento\\Checkout\\Controller\\Cart\\Add`.',
        'The controller is built by the ObjectManager with its dependencies injected, through any generated interceptor if plugins target it (DI and Plugins lessons).',
      ],
      scene: { active: ['entry', 'router', 'controller'], groups: ['server'], packet: 'controller' },
      learn: 1,
    },
    {
      title: 'The controller',
      kind: 'Code',
      body: [
        "`Add::execute()` rejects the request if the form key does not match the session (CSRF protection), loads the product through the repository for the current store (EAV lesson), then hands it to the cart.",
        'After saving it dispatches `checkout_cart_add_product_complete`, a common place for observers (Events lesson).',
      ],
      scene: { active: ['controller', 'quote'], groups: ['server'] },
      code: {
        file: 'Magento\\Checkout\\Controller\\Cart\\Add::execute() (simplified)',
        lang: 'php',
        snippet: `if (!$this->_formKeyValidator->validate($this->getRequest())) {
    return $this->resultRedirectFactory->create()->setPath('*/*/');
}
$product = $this->_initProduct();
$this->cart->addProduct($product, $params);
$this->cart->save();
$this->_eventManager->dispatch('checkout_cart_add_product_complete', [/* … */]);`,
        focus: [1, 5, 6],
      },
    },
    {
      title: 'Product to quote item',
      kind: 'Concept',
      body: [
        "`Quote::addProduct()` asks the product's **type instance** to prepare it: a simple product yields one candidate, a configurable yields the parent and the chosen child, a bundle its selections. Each candidate becomes a `quote_item` or increases the qty of a matching one.",
        'Then `sales_quote_product_add_after` and `checkout_cart_product_add_after` fire, the events used to change price or options of new items.',
      ],
      scene: { active: ['quote'], groups: ['server'], packet: 'quote' },
      learn: 2,
    },
    {
      title: 'Totals and save',
      kind: 'Code',
      body: [
        "`Cart::save()` flags the shipping address to recollect rates, runs `collectTotals()` (Totals Collectors lesson) and saves through `QuoteRepository`, writing `quote`, `quote_item` and `quote_address` rows.",
        'Every later change to the cart (qty, coupon, address, shipping method) goes through the same recalculate-and-save cycle.',
      ],
      scene: { active: ['quote', 'totals', 'db'], groups: ['server'], packet: 'db' },
      code: {
        file: 'Magento\\Checkout\\Model\\Cart::save() (simplified)',
        lang: 'php',
        snippet: `$this->_eventManager->dispatch('checkout_cart_save_before', ['cart' => $this]);
$this->getQuote()->getShippingAddress()->setCollectShippingRates(true);
$this->getQuote()->collectTotals();
$this->quoteRepository->save($this->getQuote());
$this->_eventManager->dispatch('checkout_cart_save_after', ['cart' => $this]);`,
        focus: [3, 4],
      },
      learn: 3,
    },
    {
      title: 'Back to the browser',
      kind: 'Code',
      body: [
        "Because the request is AJAX, the controller returns JSON instead of a redirect. In the browser, `customer-data` watches every completed AJAX call and matches its URL against the merged `sections.xml`.",
        "`checkout/cart/add` invalidates the `cart` section, so it is reloaded from `customer/section/load` and the minicart's Knockout bindings re-render with the new count and subtotal (UI Components lesson).",
      ],
      scene: { active: ['json', 'sections', 'minicart'], groups: ['server', 'browser', 'browser2'], packet: 'minicart' },
      code: {
        file: 'Magento/Checkout/etc/frontend/sections.xml (excerpt)',
        lang: 'xml',
        snippet: `<action name="checkout/cart/add">
    <section name="cart"/>
    <section name="directory-data"/>
</action>`,
        focus: [1, 2],
      },
      learn: 4,
    },
    {
      title: 'What stayed cached',
      kind: 'Concept',
      body: [
        'Nothing on the product page had to be purged: the page itself is shared and cached, and the cart lives only in the private `cart` section stored in the browser.',
        "That split, public pages from the full page cache and private data from AJAX sections, is why Magento storefronts can cache aggressively and still show each customer their own cart.",
      ],
      scene: { active: ['sections', 'minicart', 'entry'], groups: ['browser', 'browser2'] },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        "**AJAX POST** (skips the page cache) → **standard router** → **Cart\\Add** (form key, product) → **Quote::addProduct** (type instance, events) → **collectTotals** → **QuoteRepository::save** → **JSON** → **customer-data** reloads **cart** → **minicart** updates.",
        'Next: the other capstone, a product page request from URL rewrite to cached HTML.',
      ],
      scene: { active: ['button', 'entry', 'router', 'controller', 'quote', 'totals', 'db', 'json', 'sections', 'minicart'], groups: ['browser', 'server', 'browser2'] },
    },
  ],
};
