// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Quote/etc/db_schema.xml (quote, quote_item, quote_address, quote_address_item,
//     quote_item_option, quote_payment, quote_shipping_rate, quote_id_mask)
//   app/code/Magento/Quote/Model/QuoteManagement.php (placeOrder: payment import, checkout_submit_before,
//     submit, checkout_submit_all_after; submitQuote: validateQuote, reserveOrderId, address/item/payment
//     converters, sales_model_service_quote_submit_before, orderManagement->place, setIsActive(false),
//     sales_model_service_quote_submit_success)
//   app/code/Magento/Quote/Model/Quote/Address/ToOrder.php (DataObject\Copy fieldsets sales_convert_quote_address,
//     sales_convert_quote), Quote/etc/fieldset.xml
//   app/code/Magento/Sales/Model/Service/OrderService.php::place ($order->place(), orderRepository->save)
//   app/code/Magento/Sales/Model/Order.php (STATE_* constants; place(): sales_order_place_before, _placePayment,
//     sales_order_place_after), Sales/Model/Order/Payment.php::place (no payment_action → state new;
//     authorize / authorize_capture → processing), OfflinePayments/etc/config.xml (checkmo order_status pending)
//   app/code/Magento/Sales/Model/Order/Invoice.php::register (CAPTURE_ONLINE / CAPTURE_OFFLINE, pay(),
//     totals invoiced), Sales/Controller/Adminhtml/Order/Invoice/Save.php and
//     Shipping/Controller/Adminhtml/Order/Shipment/Save.php (order setIsInProcess(true))
//   app/code/Magento/Sales/Model/InvoiceOrder.php, ShipOrder.php (OrderStateResolverInterface)
//   app/code/Magento/Sales/Model/ResourceModel/Order.php::save → Handler/State::check (new + in process →
//     processing; nothing left to invoice or ship → complete)
//   app/code/Magento/Sales/etc/db_schema.xml (sales_order, sales_order_item, sales_order_address,
//     sales_order_payment, sales_invoice, sales_shipment, sales_creditmemo, *_grid)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'From quote to order, invoice and shipment, with the order state at each stage',
  text: {
    quote: { label: 'Quote', sub: 'quote · quote_item · quote_address' },
    submit: { label: 'QuoteManagement', sub: 'placeOrder() → submit()' },
    order: { label: 'Order', sub: 'sales_order · _item · _address' },
    payment: { label: 'Payment::place()', sub: 'authorize · capture · nothing' },
    invoice: { label: 'Invoice', sub: 'sales_invoice · pay()' },
    shipment: { label: 'Shipment', sub: 'sales_shipment · tracks' },
    stNew: { label: 'new', sub: 'status: pending' },
    stProcessing: { label: 'processing', sub: 'invoiced or shipped' },
    stComplete: { label: 'complete', sub: 'all invoiced and shipped' },
  },
  edges: [
    ['quote', 'submit'],
    ['submit', 'order'],
    ['order', 'payment'],
    ['order', 'invoice'],
    ['order', 'shipment'],
    ['stNew', 'stProcessing'],
    ['stProcessing', 'stComplete'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: { states: { x: 20, y: 292, w: 960, h: 96, label: 'order state' } },
    nodes: {
      quote: { x: 120, y: 64, w: 210 },
      submit: { x: 380, y: 64, w: 210 },
      order: { x: 640, y: 64, w: 210 },
      payment: { x: 880, y: 64, w: 200 },
      invoice: { x: 520, y: 190, w: 200 },
      shipment: { x: 780, y: 190, w: 200 },
      stNew: { x: 180, y: 344, w: 180 },
      stProcessing: { x: 500, y: 344, w: 200 },
      stComplete: { x: 820, y: 344, w: 220 },
    },
  },
  narrow: {
    viewBox: '0 0 400 450',
    groups: { states: { x: 6, y: 306, w: 388, h: 138, label: 'state' } },
    nodes: {
      quote: { x: 98, y: 36, w: 176, h: 46 },
      submit: { x: 302, y: 36, w: 176, h: 46 },
      order: { x: 302, y: 122, w: 176, h: 46 },
      payment: { x: 98, y: 122, w: 176, h: 46 },
      invoice: { x: 98, y: 220, w: 176, h: 46 },
      shipment: { x: 302, y: 220, w: 176, h: 46 },
      stNew: { x: 98, y: 350, w: 176, h: 44 },
      stProcessing: { x: 302, y: 350, w: 176, h: 44 },
      stComplete: { x: 200, y: 414, w: 200, h: 40 },
    },
  },
});

export const quoteToOrder: Lesson<FlowState> = {
  id: 'quote-to-order',
  title: 'Quote → Order → Invoice → Shipment',
  summary:
    'The life of a purchase as data: the quote that holds the cart, the conversion into an order at checkout, and how invoices and shipments move the order through its states.',
  minutes: 8,
  learn: [
    'What a quote is and where it is stored',
    'What happens inside placeOrder()',
    'How the payment action sets the first order state',
    'What invoices and shipments record',
    'How order state and status move to complete',
  ],
  ...flow,
  steps: [
    {
      title: 'Two models of a purchase',
      kind: 'Concept',
      body: [
        "Magento keeps a cart and an order apart. The **quote** is mutable: items, addresses, the chosen shipping and payment, recalculated on every change. The **order** is the frozen copy made at checkout.",
        'After the order come the documents that record what happened to it: **invoices** for money, **shipments** for goods, **credit memos** for refunds.',
      ],
      scene: { active: ['quote', 'order', 'invoice', 'shipment'] },
    },
    {
      title: 'The quote',
      kind: 'Concept',
      body: [
        'A quote is a row in `quote` with `quote_item` rows (plus `quote_item_option` for custom options), a billing and a shipping `quote_address`, `quote_shipping_rate` rows for the rates offered, and a `quote_payment`.',
        'Guest carts are reached through `quote_id_mask`, a random masked id used by REST and GraphQL so cart ids cannot be guessed. An active quote has `is_active = 1`.',
      ],
      scene: { active: ['quote'] },
      learn: 0,
    },
    {
      title: 'placeOrder()',
      kind: 'Code',
      body: [
        "`QuoteManagement::placeOrder()` imports the payment data, fills guest details, then calls `submit()`. That validates the quote, reserves the order increment id and converts addresses, items and payment into their order counterparts.",
        'The converters copy fields listed in `fieldset.xml` (such as `sales_convert_quote_address`), so a module can carry a custom quote field over to the order by adding it there.',
      ],
      scene: { active: ['quote', 'submit', 'order'], packet: 'order' },
      code: {
        file: 'Magento\\Quote\\Model\\QuoteManagement::submitQuote() (simplified)',
        lang: 'php',
        snippet: `$this->submitQuoteValidator->validateQuote($quote);
$quote->reserveOrderId();
// … convert addresses, items and payment into the new $order …
$this->eventManager->dispatch('sales_model_service_quote_submit_before', ['order' => $order, 'quote' => $quote]);
$order = $this->orderManagement->place($order);
$quote->setIsActive(false);
$this->eventManager->dispatch('sales_model_service_quote_submit_success', ['order' => $order, 'quote' => $quote]);`,
        focus: [5, 6],
      },
      learn: 1,
    },
    {
      title: 'Placing the payment',
      kind: 'Code',
      body: [
        "`OrderService::place()` calls `$order->place()`, which runs `Payment::place()`, then saves the order. The method's **payment action** decides what happens to the money and the first state.",
        'No action (Check / Money order): the order is `new` with status `pending`. `authorize` reserves the amount; `authorize_capture` also captures it and creates the invoice. Either of those puts the order in `processing`.',
      ],
      scene: { active: ['order', 'payment', 'stNew', 'stProcessing'], groups: ['states'], packet: 'payment' },
      code: {
        file: 'Magento\\Sales\\Model\\Order\\Payment::place() (simplified)',
        lang: 'php',
        snippet: `$orderState = Order::STATE_NEW;
$action = $methodInstance->getConfigPaymentAction();
if ($action) {
    $orderState = Order::STATE_PROCESSING;
    $this->processAction($action, $order);   // authorize, capture or order
}`,
        focus: [1, 4, 5],
      },
      learn: 2,
    },
    {
      title: 'State and status',
      kind: 'Concept',
      body: [
        'An order has a **state**, a fixed code the workflow depends on (`new`, `pending_payment`, `processing`, `complete`, `closed`, `canceled`, `holded`, `payment_review`), and a **status**, a label assigned to a state.',
        "Merchants can add statuses such as \"awaiting stock\" to a state, but code should check the state. The order and its items, addresses and payment now live in the `sales_order*` tables, and a `sales_order_grid` row feeds the admin grid.",
      ],
      scene: { active: ['order', 'stNew', 'stProcessing', 'stComplete'], groups: ['states'] },
    },
    {
      title: 'Invoices',
      kind: 'Code',
      body: [
        'An invoice says which items and amounts were billed. Registering it with capture "online" calls the gateway; "offline" (or a non-gateway method) just marks it paid. Either way the order\'s `total_invoiced` and `total_paid` grow.',
        'Partial invoices are allowed: invoice two of three items now and the rest later.',
      ],
      scene: { active: ['order', 'invoice', 'stProcessing'], groups: ['states'], packet: 'invoice' },
      code: {
        file: 'Magento\\Sales\\Model\\Order\\Invoice::register() (simplified)',
        lang: 'php',
        snippet: `if ($captureCase == self::CAPTURE_ONLINE) {
    $this->capture();          // payment gateway
} elseif ($captureCase == self::CAPTURE_OFFLINE) {
    $this->pay();              // just record it as paid
}
$order->setTotalInvoiced($order->getTotalInvoiced() + $this->getGrandTotal());`,
        focus: [2, 4],
      },
      learn: 3,
    },
    {
      title: 'Shipments and complete',
      kind: 'Code',
      body: [
        'A shipment lists shipped items and tracking numbers. The admin invoice and shipment actions mark the order as in process, and every order save runs the **state handler** (the `invoice` and `ship` service APIs use their own state resolver to the same effect).',
        'A `new` order in process becomes `processing`. Once nothing is left to invoice and nothing left to ship, it becomes `complete`; when everything has also been refunded, `closed`.',
      ],
      scene: { active: ['order', 'shipment', 'stProcessing', 'stComplete'], groups: ['states'], packet: 'stComplete' },
      code: {
        file: 'Magento\\Sales\\Model\\ResourceModel\\Order\\Handler\\State::check() (simplified)',
        lang: 'php',
        snippet: `if ($currentState == Order::STATE_NEW && $order->getIsInProcess()) {
    $order->setState(Order::STATE_PROCESSING);
}
if (!$order->canInvoice() && $currentState === Order::STATE_PROCESSING && !$order->canShip()) {
    $order->setState(Order::STATE_COMPLETE);
}`,
        focus: [2, 5],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        'The **quote** is the editable cart; **placeOrder()** validates it, converts it into an **order** and deactivates it. The **payment action** sets the first state; **invoices** record money and **shipments** record goods, and the state handler moves the order from **new** to **processing** to **complete**.',
        "Next: how the quote's numbers are calculated, by totals collectors.",
      ],
      scene: {
        active: ['quote', 'submit', 'order', 'payment', 'invoice', 'shipment', 'stNew', 'stProcessing', 'stComplete'],
        groups: ['states'],
      },
    },
  ],
};
