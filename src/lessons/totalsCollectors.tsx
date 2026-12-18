// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Quote/etc/sales.xml (section quote, group totals: subtotal 100, shipping 350, grand_total 550),
//     Tax/etc/sales.xml (tax_subtotal 200, tax_shipping 375, tax 450), SalesRule/etc/sales.xml (discount 300,
//     shipping_discount 400), Weee/etc/sales.xml (weee 225, weee_tax 460)
//   app/code/Magento/Sales/Model/Config/Ordered.php (collectors sorted by sort_order)
//   app/code/Magento/Quote/Model/Quote.php::collectTotals (totals_collected_flag)
//   app/code/Magento/Quote/Model/Quote/TotalsCollector.php (collect: sales_quote_collect_totals_before/after,
//     per address collectAddressTotals; collectors' collect($quote, $shippingAssignment, $total))
//   app/code/Magento/Quote/Model/Quote/Address/Total/AbstractTotal.php (_setAmount / _addAmount by code),
//     Subtotal.php (_addAmount(row total); fetch() returns code, title, value), Grand.php
//     (array_sum($total->getAllTotalAmounts())), SalesRule/Model/Quote/Discount.php (addTotalAmount(-discount))
//   app/code/Magento/Quote/Model/Quote/Address/Total/Collector.php (sales/totals_sort orders the display only)
//   app/code/Magento/Sales/etc/sales.xml (order_invoice and order_creditmemo collector sections)
// Amounts in the example (prices, discount, tax rate) are illustrative.
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Totals collectors running in sort order over a quote address',
  text: {
    start: { label: 'collectTotals()', sub: 'per quote address' },
    subtotal: { label: 'subtotal · 100', sub: '+50.00' },
    taxSubtotal: { label: 'tax_subtotal · 200', sub: 'prices incl./excl. tax' },
    discount: { label: 'discount · 300', sub: '−5.00 (10% rule)' },
    shipping: { label: 'shipping · 350', sub: '+10.00 (flat rate)' },
    tax: { label: 'tax · 450', sub: '+3.60' },
    grand: { label: 'grand_total · 550', sub: '= 58.60' },
    total: { label: 'Address\\Total', sub: 'total_amounts by code' },
    display: { label: 'fetch() → cart summary', sub: 'ordered by sales/totals_sort' },
  },
  edges: [
    ['start', 'subtotal'],
    ['subtotal', 'taxSubtotal'],
    ['taxSubtotal', 'discount'],
    ['discount', 'shipping'],
    ['shipping', 'tax'],
    ['tax', 'grand'],
    ['grand', 'total'],
    ['total', 'display'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    nodes: {
      start: { x: 130, y: 60, w: 200 },
      subtotal: { x: 380, y: 60, w: 200 },
      taxSubtotal: { x: 630, y: 60, w: 210 },
      discount: { x: 870, y: 60, w: 200 },
      shipping: { x: 870, y: 190, w: 200 },
      tax: { x: 630, y: 190, w: 200 },
      grand: { x: 380, y: 190, w: 200 },
      total: { x: 380, y: 330, w: 220 },
      display: { x: 720, y: 330, w: 280 },
    },
  },
  narrow: {
    viewBox: '0 0 400 450',
    nodes: {
      start: { x: 98, y: 36, w: 176, h: 46 },
      subtotal: { x: 302, y: 36, w: 176, h: 46 },
      taxSubtotal: { x: 302, y: 122, w: 176, h: 46 },
      discount: { x: 98, y: 122, w: 176, h: 46 },
      shipping: { x: 98, y: 208, w: 176, h: 46 },
      tax: { x: 302, y: 208, w: 176, h: 46 },
      grand: { x: 302, y: 294, w: 176, h: 46 },
      total: { x: 98, y: 294, w: 176, h: 46 },
      display: { x: 200, y: 404, w: 260, h: 46 },
    },
  },
});

export const totalsCollectors: Lesson<FlowState> = {
  id: 'totals-collectors',
  title: 'Totals Collectors',
  summary:
    'How the quote calculates its numbers: a chain of collectors declared in sales.xml, run in sort order over each address, each adding its own amount, with grand total summing them all.',
  minutes: 7,
  learn: [
    'Where collectors are declared, and how they are ordered',
    'What collect() receives and how a collector adds its amount',
    'How grand_total adds up every amount',
    'How fetch() feeds the cart summary',
    'Where to hook in your own fee',
  ],
  ...flow,
  steps: [
    {
      title: 'A pipeline of totals',
      kind: 'Concept',
      body: [
        "Every change to a cart (adding an item, applying a coupon, choosing shipping) ends with `$quote->collectTotals()`. It does not compute one big formula: it runs a chain of small **totals collectors**, each responsible for one line.",
        'This example cart: two T-shirts at 25.00, a 10% coupon, flat-rate shipping and an 8% tax rate (amounts are illustrative).',
      ],
      scene: { active: ['start', 'subtotal', 'taxSubtotal', 'discount', 'shipping', 'tax', 'grand'] },
    },
    {
      title: 'Declared in sales.xml',
      kind: 'Code',
      body: [
        "Modules register collectors in `etc/sales.xml` under the `quote` section's `totals` group, each with a `sort_order`. All files are merged and the collectors run from the lowest number up.",
        'Core interleaves them across modules: Quote 100, Tax 200, SalesRule 300 (discount), Quote 350 (shipping), Tax 375, SalesRule 400 (shipping discount), Tax 450, then Quote 550 for the grand total. Weee (fixed product taxes) slots in at 225 and 460.',
      ],
      scene: { active: ['subtotal', 'taxSubtotal', 'discount', 'shipping', 'tax', 'grand'] },
      code: {
        file: 'Magento/Quote/etc/sales.xml',
        lang: 'xml',
        snippet: `<section name="quote">
    <group name="totals">
        <item name="subtotal" instance="Magento\\Quote\\Model\\Quote\\Address\\Total\\Subtotal" sort_order="100"/>
        <item name="shipping" instance="Magento\\Quote\\Model\\Quote\\Address\\Total\\Shipping" sort_order="350"/>
        <item name="grand_total" instance="Magento\\Quote\\Model\\Quote\\Address\\Total\\Grand" sort_order="550"/>
    </group>
</section>`,
        focus: [3, 4, 5],
      },
      learn: 0,
    },
    {
      title: 'Per address',
      kind: 'Code',
      body: [
        "`TotalsCollector` runs the chain once for **each quote address**, with a fresh `Address\\Total` object and a shipping assignment holding that address's items. With one shipping address, the items and amounts sit there and the billing address totals stay at zero.",
        'Events around the run, `sales_quote_address_collect_totals_before` and `_after`, let modules prepare or adjust without being a collector.',
      ],
      scene: { active: ['start', 'subtotal', 'total'], packet: 'subtotal' },
      code: {
        file: 'Magento\\Quote\\Model\\Quote\\TotalsCollector::collectAddressTotals() (excerpt)',
        lang: 'php',
        snippet: `foreach ($this->collectorList->getCollectors($quote->getStoreId()) as $collector) {
    $collector->collect($quote, $shippingAssignment, $total);
}`,
        focus: [2],
      },
    },
    {
      title: 'Each adds its own amount',
      kind: 'Code',
      body: [
        "A collector extends `AbstractTotal` and records its line under its own code with `_setAmount()` or `_addAmount()`. Subtotal adds each item's row total (+50.00); the discount collector adds a negative amount (−5.00); shipping sets the rate's price (+10.00).",
        'Collectors read what earlier ones left on the total, which is why order matters: tax at 450 runs after the discount (300) and shipping (350), so it can tax the discounted amount and shipping when configured to.',
      ],
      scene: { active: ['subtotal', 'discount', 'shipping', 'tax', 'total'], packet: 'tax' },
      code: {
        file: 'Magento\\Quote\\Model\\Quote\\Address\\Total\\Subtotal::collect() (excerpt)',
        lang: 'php',
        snippet: `$this->_addAmount($item->getRowTotal());
$this->_addBaseAmount($item->getBaseRowTotal());`,
        focus: [1],
      },
      learn: 1,
    },
    {
      title: 'Grand total sums them',
      kind: 'Code',
      body: [
        "The grand total collector does no business logic: it adds up every amount recorded so far, whatever module recorded it. That is what makes the chain extensible.",
        '50.00 − 5.00 + 10.00 + 3.60 = 58.60. Every amount is kept twice, in store currency and in base currency (`base_*`).',
      ],
      scene: { active: ['grand', 'total'], packet: 'grand', packetLabel: '58.60' },
      code: {
        file: 'Magento\\Quote\\Model\\Quote\\Address\\Total\\Grand::collect() (excerpt)',
        lang: 'php',
        snippet: `$totals = array_sum($total->getAllTotalAmounts());
$baseTotals = array_sum($total->getAllBaseTotalAmounts());
$grandTotal = $this->priceRounder->roundPrice($total->getGrandTotal() + $totals, 4);`,
        focus: [1],
      },
      learn: 2,
    },
    {
      title: 'fetch() for display',
      kind: 'Code',
      body: [
        "Calculating and showing are separate. Each collector's `fetch()` returns a segment (code, title, value), and the cart summary, checkout sidebar and the totals REST endpoint list those segments.",
        "Display order comes from Stores > Configuration > Sales > Sales > Checkout Totals Sort Order (`sales/totals_sort`), not from `sort_order`.",
      ],
      scene: { active: ['total', 'display'], packet: 'display' },
      code: {
        file: 'Magento\\Quote\\Model\\Quote\\Address\\Total\\Subtotal::fetch()',
        lang: 'php',
        snippet: `return [
    'code' => $this->getCode(),
    'title' => $this->getLabel(),
    'value' => $total->getSubtotal()
];`,
        focus: [1],
      },
      learn: 3,
    },
    {
      title: 'Adding your own fee',
      kind: 'Concept',
      body: [
        'A custom fee (say, gift wrapping at sort order 420, before tax) needs a collector in `sales.xml`, a `collect()` that calls `_setAmount()`, a `fetch()` for display, and usually a JS component for the checkout summary.',
        'The order does not rerun the quote collectors; it copies amounts from the quote. Copy your fee to order fields via `fieldset.xml` (or an observer), and add collectors to the `order_invoice` and `order_creditmemo` sections if it must be invoiced or refunded.',
      ],
      scene: { active: ['shipping', 'tax', 'grand', 'total'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        "`collectTotals()` runs the **collectors** from `sales.xml` in **sort order**, once per **address**. Each records its own amount by code; **grand_total** sums them all; **fetch()** turns them into the lines customers see.",
        'Next: where the shipping and payment collectors get their rates and methods.',
      ],
      scene: { active: ['start', 'subtotal', 'taxSubtotal', 'discount', 'shipping', 'tax', 'grand', 'total', 'display'] },
    },
  ],
};
