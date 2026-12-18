// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Checkout/etc/webapi.xml (/V1/carts/mine/shipping-information, payment-information)
//   app/code/Magento/Quote/Model/Quote/Address.php (requestShippingRates → RateCollectorInterface::collectRates;
//     addShippingRate), Shipping/etc/di.xml (RateCollectorInterface preference = Magento\Shipping\Model\Shipping)
//   app/code/Magento/Shipping/Model/Shipping.php (collectRates: every carrier under config "carriers", or
//     limit_carrier; prepareCarrier: available? checkAvailableShipCountries, processAdditionalValidation;
//     collectCarrierRates → $carrier->collectRates($request))
//   app/code/Magento/OfflineShipping/Model/Carrier/Flatrate.php (active flag, carrier/method "flatrate"),
//     OfflineShipping/etc/config.xml (flatrate: price 5.00, type I = per item)
//   app/code/Magento/Quote/Model/Quote/Address/Total/Shipping.php (collectShippingRates; the rate whose code
//     equals the address shipping_method sets the shipping amount)
//   app/code/Magento/Payment/Model/MethodList.php::getAvailableMethods (active list, isAvailable, checks:
//     use checkout, country, currency, order total min/max)
//   app/code/Magento/Payment/Model/Method/Adapter.php (authorize()/capture() → executeCommand → commandPool),
//     Payment/Gateway/Command/GatewayCommand.php::execute (request builder → transfer factory → client →
//     validator → handler)
//   No core 2.4.7 module declares a gateway Adapter facade (Braintree ships as the separate PayPal_Braintree
//   extension), so the di.xml example is an invented Vendor\Pay module (labelled).
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Shipping rate collection and the payment method and gateway pipeline',
  text: {
    address: { label: 'Shipping address', sub: 'checkout step 1' },
    collector: { label: 'Shipping::collectRates()', sub: 'loop over carriers/*' },
    flatrate: { label: 'flatrate carrier', sub: '5.00 per item' },
    other: { label: 'tablerate, ups, …', sub: 'inactive → skipped' },
    rates: { label: 'quote_shipping_rate', sub: 'flatrate_flatrate 10.00' },
    methods: { label: 'MethodList', sub: 'active + isAvailable + checks' },
    adapter: { label: 'Method Adapter', sub: 'authorize() / capture()' },
    command: { label: 'GatewayCommand', sub: 'builder → client → handler' },
    gateway: { label: 'Payment provider API', sub: 'HTTP request' },
  },
  edges: [
    ['address', 'collector'],
    ['collector', 'flatrate'],
    ['collector', 'other'],
    ['flatrate', 'rates'],
    ['methods', 'adapter'],
    ['adapter', 'command'],
    ['command', 'gateway'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: {
      ship: { x: 20, y: 16, w: 960, h: 176, label: 'shipping' },
      pay: { x: 20, y: 230, w: 960, h: 158, label: 'payment' },
    },
    nodes: {
      address: { x: 130, y: 76, w: 200 },
      collector: { x: 380, y: 76, w: 220 },
      flatrate: { x: 640, y: 76, w: 190 },
      other: { x: 640, y: 152, w: 190, h: 44 },
      rates: { x: 870, y: 76, w: 190 },
      methods: { x: 140, y: 310, w: 220 },
      adapter: { x: 400, y: 310, w: 200 },
      command: { x: 640, y: 310, w: 210 },
      gateway: { x: 870, y: 310, w: 190 },
    },
  },
  narrow: {
    viewBox: '0 0 400 470',
    groups: {
      ship: { x: 6, y: 6, w: 388, h: 216, label: 'shipping' },
      pay: { x: 6, y: 262, w: 388, h: 202, label: 'payment' },
    },
    nodes: {
      address: { x: 98, y: 56, w: 176, h: 46 },
      collector: { x: 302, y: 56, w: 176, h: 46 },
      flatrate: { x: 302, y: 128, w: 176, h: 44 },
      other: { x: 98, y: 128, w: 176, h: 44 },
      rates: { x: 302, y: 192, w: 176, h: 40 },
      methods: { x: 98, y: 312, w: 176, h: 46 },
      adapter: { x: 302, y: 312, w: 176, h: 46 },
      command: { x: 302, y: 412, w: 176, h: 46 },
      gateway: { x: 98, y: 412, w: 176, h: 46 },
    },
  },
});

export const paymentShipping: Lesson<FlowState> = {
  id: 'payment-shipping',
  title: 'Payment & Shipping Pipelines',
  summary:
    'How checkout finds shipping rates by asking every active carrier, and how payment methods are filtered and then talk to a provider through gateway commands.',
  minutes: 7,
  learn: [
    'How a rate request reaches every active carrier',
    'What a carrier returns and where rates are stored',
    'How the chosen rate becomes the shipping total',
    'How available payment methods are filtered',
    'How the gateway command pattern talks to a provider',
  ],
  ...flow,
  steps: [
    {
      title: 'Two pipelines in checkout',
      kind: 'Concept',
      body: [
        'Checkout has two calls that matter: `shipping-information` saves the address and chosen method, and `payment-information` saves the payment method and places the order.',
        'Behind the first sits rate collection across **carriers**; behind the second, filtering of **payment methods** and, for online methods, **gateway commands**.',
      ],
      scene: { active: ['address', 'collector', 'rates', 'methods', 'adapter'], groups: ['ship', 'pay'] },
    },
    {
      title: 'Asking every carrier',
      kind: 'Code',
      body: [
        "When the address changes, the quote address builds a `RateRequest` (destination, weight, items, value) and hands it to `Magento\\Shipping\\Model\\Shipping::collectRates()`.",
        'That loops over every carrier configured under `carriers/*` for the store. A carrier that is inactive, does not ship to the country or fails its own validation is skipped.',
      ],
      scene: { active: ['address', 'collector', 'flatrate', 'other'], groups: ['ship'], miss: ['other'], packet: 'collector' },
      code: {
        file: 'Magento\\Shipping\\Model\\Shipping::collectRates() (excerpt)',
        lang: 'php',
        snippet: `$carriers = $this->_scopeConfig->getValue('carriers', ScopeInterface::SCOPE_STORE, $storeId);
foreach ($carriers as $carrierCode => $carrierConfig) {
    $this->collectCarrierRates($carrierCode, $request);
}`,
        focus: [2, 3],
      },
      learn: 0,
    },
    {
      title: 'A carrier',
      kind: 'Code',
      body: [
        "A carrier is a class named in `config.xml` under `carriers/<code>/model`, plus admin fields in `system.xml`. Its `collectRates()` returns a result with one or more **methods**, each with a price.",
        'Flat rate defaults to 5.00 per item, so two T-shirts give 10.00. Real-time carriers such as UPS call an external API here, which is why rate requests can be slow.',
      ],
      scene: { active: ['collector', 'flatrate', 'rates'], groups: ['ship'], packet: 'rates', packetLabel: '10.00' },
      code: {
        file: 'Magento\\OfflineShipping\\Model\\Carrier\\Flatrate::collectRates() (simplified)',
        lang: 'php',
        snippet: `if (!$this->getConfigFlag('active')) {
    return false;
}
$result = $this->_rateResultFactory->create();
$shippingPrice = $this->getShippingPrice($request, $freeBoxes);
$result->append($this->createResultMethod($shippingPrice));   // carrier & method "flatrate"
return $result;`,
        focus: [5, 6],
      },
      learn: 1,
    },
    {
      title: 'From rate to total',
      kind: 'Concept',
      body: [
        "The rates are stored as `quote_shipping_rate` rows, each with a code `<carrier>_<method>`, such as `flatrate_flatrate`. The customer's choice is saved as the address `shipping_method`.",
        'During totals collection the shipping collector finds the rate whose code matches and records its price as the shipping amount, the +10.00 from the previous lesson.',
      ],
      scene: { active: ['rates', 'address'], groups: ['ship'] },
      learn: 2,
    },
    {
      title: 'Which payment methods',
      kind: 'Code',
      body: [
        "`MethodList::getAvailableMethods()` starts from the active methods (`payment/<code>/active`), asks each `isAvailable()`, then runs the standard checks: usable in checkout, allowed for the country and currency, order total within min and max.",
        'Only methods that pass all of them are shown, and `placeOrder()` runs the same checks again on the chosen method.',
      ],
      scene: { active: ['methods'], groups: ['pay'], packet: 'methods' },
      code: {
        file: 'Magento\\Payment\\Model\\MethodList::getAvailableMethods() (excerpt)',
        lang: 'php',
        snippet: `foreach ($this->getPaymentMethodList()->getActiveList($store) as $method) {
    $methodInstance = $this->getPaymentMethodInstanceFactory()->create($method);
    if ($methodInstance->isAvailable($quote) && $this->_canUseMethod($methodInstance, $quote)) {
        $availableMethods[] = $methodInstance;
    }
}`,
        focus: [3],
      },
      learn: 3,
    },
    {
      title: 'Gateway commands',
      kind: 'Code',
      body: [
        "Online payment integrations use the **gateway** pattern: a method is a virtual type of `Magento\\Payment\\Model\\Method\\Adapter`. When `Payment::place()` calls `authorize()` or `capture()`, the adapter runs the command of that name from its command pool.",
        'A `GatewayCommand` is a fixed pipeline: a **request builder** makes the payload, a **transfer factory** wraps it, a **client** sends it, then a **validator** checks the response and a **handler** stores the transaction id on the payment.',
      ],
      scene: { active: ['adapter', 'command', 'gateway'], groups: ['pay'], packet: 'gateway' },
      code: {
        file: 'di.xml of an invented Vendor\\Pay module (simplified)',
        lang: 'xml',
        snippet: `<virtualType name="VendorPayFacade" type="Magento\\Payment\\Model\\Method\\Adapter">
    <arguments>
        <argument name="code" xsi:type="const">Vendor\\Pay\\Model\\Ui\\ConfigProvider::CODE</argument>
        <argument name="commandPool" xsi:type="object">VendorPayCommandPool</argument>
    </arguments>
</virtualType>
<virtualType name="VendorPayAuthorizeCommand" type="Magento\\Payment\\Gateway\\Command\\GatewayCommand">
    <arguments>
        <argument name="requestBuilder" xsi:type="object">VendorPayAuthorizeRequest</argument>
        <argument name="transferFactory" xsi:type="object">Vendor\\Pay\\Gateway\\Http\\TransferFactory</argument>
        <argument name="client" xsi:type="object">Vendor\\Pay\\Gateway\\Http\\Client</argument>
        <argument name="handler" xsi:type="object">VendorPayResponseHandler</argument>
    </arguments>
</virtualType>`,
        focus: [1, 7, 9, 11, 12],
      },
      learn: 4,
    },
    {
      title: 'Why it is built this way',
      kind: 'Concept',
      body: [
        'Each piece is small and replaceable through `di.xml`: one provider might need a different request builder for capture, or an extra handler for 3-D Secure, without touching the others.',
        'Offline methods such as Check / Money order skip all of this: they have no payment action, so no command runs, and the order simply waits as `pending`.',
      ],
      scene: { active: ['methods', 'adapter', 'command'], groups: ['pay'] },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        "Shipping: a **RateRequest** goes to every active **carrier**; their methods become **quote_shipping_rate** rows, and the chosen one becomes the shipping total. Payment: **MethodList** filters methods by availability checks; online methods run **gateway commands** (builder → transfer → client → validator → handler).",
        'Next: the two capstones, following a whole add-to-cart and a whole product page through everything so far.',
      ],
      scene: {
        active: ['address', 'collector', 'flatrate', 'rates', 'methods', 'adapter', 'command', 'gateway'],
        groups: ['ship', 'pay'],
      },
    },
  ],
};
