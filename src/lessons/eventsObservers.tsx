// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/Controller/Account/LoginPost.php (calls session->setCustomerDataAsLoggedIn)
//   app/code/Magento/Customer/Model/Session.php::setCustomerAsLoggedIn, setCustomerDataAsLoggedIn (dispatch customer_login)
//   customer_login observers: Catalog/etc/frontend/events.xml (BindCustomerLoginObserver, shared="false"),
//     Checkout/etc/frontend (LoadCustomerQuoteObserver), Wishlist/etc/frontend (CustomerLogin),
//     PageCache/etc/events.xml (FlushFormKey, global), Customer/etc/frontend (LogLastLoginAtObserver),
//     Reports/etc/frontend (CustomerLoginObserver)
//   app/code/Magento/Customer/Observer/LogLastLoginAtObserver.php::execute
//   lib/internal/Magento/Framework/Event/Manager.php::dispatch (lower-cases name, loops observers, no return value)
//   lib/internal/Magento/Framework/Event/Invoker/InvokerDefault.php (disabled, shared=false → create, ObserverInterface)
//   lib/internal/Magento/Framework/Event/Config/Reader.php (merge by event name + observer name),
//     Config/Converter.php (disabled, shared; no sortOrder)
//   lib/internal/Magento/Framework/Model/AbstractModel.php (model_* and <eventPrefix>_* load/save/delete events,
//     _getEventData), app/code/Magento/Catalog/Model/Product.php (_eventPrefix catalog_product, _eventObject product)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const obs = ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'];

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'The customer_login event and its observers',
  text: {
    loginpost: { label: 'LoginPost', sub: 'customer signs in' },
    session: { label: 'Customer\\Model\\Session', sub: 'setCustomerDataAsLoggedIn()' },
    manager: { label: 'Event\\Manager', sub: "dispatch('customer_login')" },
    config: { label: 'events.xml', sub: 'merged for the area' },
    o1: { label: 'Catalog', sub: 'BindCustomerLoginObserver' },
    o2: { label: 'Checkout', sub: 'LoadCustomerQuoteObserver' },
    o3: { label: 'Wishlist', sub: 'CustomerLogin' },
    o4: { label: 'PageCache', sub: 'FlushFormKey (global)' },
    o5: { label: 'Customer', sub: 'LogLastLoginAtObserver' },
    o6: { label: 'Reports', sub: 'CustomerLoginObserver' },
  },
  edges: [
    ['loginpost', 'session'],
    ['session', 'manager'],
    ['manager', 'config'],
    ...obs.map((o) => ['manager', o] as [string, string]),
  ],
  wide: {
    viewBox: '0 0 1000 430',
    groups: { observers: { x: 640, y: 8, w: 350, h: 414, label: 'observers of customer_login' } },
    nodes: {
      loginpost: { x: 130, y: 80, w: 200 },
      session: { x: 130, y: 215, w: 230 },
      manager: { x: 430, y: 215, w: 230 },
      config: { x: 430, y: 355, w: 200 },
      o1: { x: 815, y: 62, w: 250, h: 46 },
      o2: { x: 815, y: 124, w: 250, h: 46 },
      o3: { x: 815, y: 186, w: 250, h: 46 },
      o4: { x: 815, y: 248, w: 250, h: 46 },
      o5: { x: 815, y: 310, w: 250, h: 46 },
      o6: { x: 815, y: 372, w: 250, h: 46 },
    },
  },
  narrow: {
    viewBox: '0 0 400 440',
    hideEdges: obs.map((o) => `manager>${o}`),
    groups: { observers: { x: 6, y: 220, w: 388, h: 212, label: 'observers of customer_login' } },
    nodes: {
      loginpost: { x: 104, y: 40, w: 190, h: 48 },
      session: { x: 296, y: 40, w: 188, h: 48 },
      manager: { x: 104, y: 140, w: 190, h: 48 },
      config: { x: 296, y: 140, w: 188, h: 48 },
      o1: { x: 104, y: 274, w: 190, h: 46 },
      o2: { x: 296, y: 274, w: 188, h: 46 },
      o3: { x: 104, y: 334, w: 190, h: 46 },
      o4: { x: 296, y: 334, w: 188, h: 46 },
      o5: { x: 104, y: 394, w: 190, h: 46 },
      o6: { x: 296, y: 394, w: 188, h: 46 },
    },
  },
});

export const eventsObservers: Lesson<FlowState> = {
  id: 'events-observers',
  title: 'Events & Observers',
  summary:
    'Publish and subscribe inside a request: how code dispatches an event, how modules observe it, and what observers can and cannot do.',
  minutes: 7,
  learn: [
    'How events differ from plugins',
    'How code dispatches an event with data',
    'How observers are declared, per area',
    'What an observer receives and can do',
    'Ordering, disabling, and the events every model fires',
  ],
  ...flow,
  steps: [
    {
      title: 'Publish and subscribe',
      kind: 'Concept',
      body: [
        'Some code announces "this happened" by name, and any module can subscribe in `events.xml`. The dispatching code doesn\'t know who is listening.',
        'Unlike plugins, events exist only where someone calls `dispatch()`, and observers cannot change a return value.',
      ],
      scene: { active: ['manager', ...obs], groups: ['observers'] },
      learn: 0,
    },
    {
      title: 'Dispatching',
      kind: 'Code',
      body: [
        'After a successful login, `LoginPost` calls `setCustomerDataAsLoggedIn()` on the customer session, which dispatches `customer_login` with the customer model as data.',
        'The event manager lower-cases the name; by convention names are `snake_case`.',
      ],
      scene: { active: ['loginpost', 'session', 'manager'], packet: 'manager', packetLabel: 'customer_login' },
      code: {
        file: 'Customer\\Model\\Session::setCustomerDataAsLoggedIn() (excerpt)',
        lang: 'php',
        snippet: `$this->_eventManager->dispatch('customer_login', ['customer' => $customerModel]);
$this->_eventManager->dispatch('customer_data_object_login', ['customer' => $customer]);`,
        focus: [1],
      },
      learn: 1,
    },
    {
      title: 'Declaring an observer',
      kind: 'Code',
      body: [
        'An observer is an `<observer>` with a unique name inside an `<event>`. Files in `etc/frontend/` only apply to the storefront; `etc/events.xml` applies to every area, which is how `PageCache` hears logins from anywhere.',
        '`Magento_Customer` records the last login time this way.',
      ],
      scene: { active: ['manager', 'config', 'o5'], groups: ['observers'] },
      code: {
        file: 'Magento/Customer/etc/frontend/events.xml (excerpt)',
        lang: 'xml',
        snippet: `<event name="customer_login">
    <observer name="customer_log_login"
              instance="Magento\\Customer\\Observer\\LogLastLoginAtObserver" />
</event>`,
        focus: [1, 2, 3],
      },
      learn: 2,
    },
    {
      title: 'Six modules listen',
      kind: 'Flow',
      body: [
        'In the storefront, six core modules observe `customer_login`: Catalog (compare list), Checkout (the customer\'s quote), Wishlist, PageCache (form key), Customer (last login) and Reports.',
        'They all run synchronously, one after another, inside the login request. A slow observer slows the login.',
      ],
      scene: { active: ['manager', ...obs], packet: 'manager', groups: ['observers'] },
    },
    {
      title: 'Inside dispatch()',
      kind: 'Code',
      body: [
        'For each observer the manager wraps the data in an `Observer` object and calls the invoker. Observers are shared by default; `shared="false"` builds a new one each time, as Catalog\'s does.',
        'An observer marked `disabled="true"` is skipped.',
      ],
      scene: { active: ['manager', 'config', ...obs], groups: ['observers'] },
      code: {
        file: 'Event\\Manager::dispatch() (simplified)',
        lang: 'php',
        snippet: `foreach ($this->_eventConfig->getObservers($eventName) as $observerConfig) {
    $event = new \\Magento\\Framework\\Event($data);
    $event->setName($eventName);
    $wrapper = new Observer();
    $wrapper->setData(array_merge(['event' => $event], $data));
    $this->_invoker->dispatch($observerConfig, $wrapper);
}`,
        focus: [1, 6],
      },
    },
    {
      title: 'An observer',
      kind: 'Code',
      body: [
        'Observers implement `ObserverInterface::execute(Observer $observer)`. The data comes back through magic getters: `getEvent()->getCustomer()`.',
        'The return value is ignored. To influence the outcome an observer changes the objects it was given, or throws.',
      ],
      scene: { active: ['o5'], groups: ['observers'] },
      code: {
        file: 'Magento\\Customer\\Observer\\LogLastLoginAtObserver (simplified)',
        lang: 'php',
        snippet: `public function execute(Observer $observer)
{
    $this->logger->log(
        $observer->getEvent()->getCustomer()->getId(),
        ['last_login_at' => (new \\DateTime())->format(DateTime::DATETIME_PHP_FORMAT)]
    );
}`,
        focus: [1, 4],
      },
      learn: 3,
    },
    {
      title: 'Order, disabling, model events',
      kind: 'Code',
      body: [
        'Observers have no `sortOrder`: they run in config merge order, so never depend on it. Redeclaring another module\'s observer with the same event and observer name and `disabled="true"` switches it off.',
        'Every model fires generic and prefixed events on load, save and delete. A product save fires `catalog_product_save_after` with the product under `product`.',
      ],
      scene: { active: ['manager', 'config'] },
      code: {
        file: 'Magento\\Framework\\Model\\AbstractModel::afterSave() (excerpt)',
        lang: 'php',
        snippet: `$this->_eventManager->dispatch('model_save_after', ['object' => $this]);
// ...
$this->_eventManager->dispatch($this->_eventPrefix . '_save_after', $this->_getEventData());`,
        focus: [3],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**dispatch(name, data) → events.xml for the area → each observer\'s execute(), in merge order.** Synchronous, no return value, only where an event is dispatched.',
        'Next: choosing between a plugin, an observer and a preference.',
      ],
      scene: { active: ['loginpost', 'session', 'manager', 'config', ...obs], groups: ['observers'] },
    },
  ],
};
