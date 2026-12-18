// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/etc/webapi.xml (GET /V1/products/:sku → ProductRepositoryInterface::get)
//   app/code/Magento/Catalog/etc/di.xml (preference ProductRepositoryInterface → Model\ProductRepository)
//   app/code/Magento/Catalog/Helper/Product.php::initProduct (calls productRepository->getById)
//   app/code/Magento/Catalog/Controller/Product/View.php, Helper/Product/View.php::prepareAndRender
//   app/code/Magento/Catalog/Model/ProductRepository.php::get (factory, getIdBySku, load)
//   app/code/Magento/Catalog/Model/Product.php::_construct (_init ResourceModel\Product), getPrice, isSalable, getProductUrl
//   app/code/Magento/Catalog/etc/db_schema.xml (table catalog_product_entity)
//   app/code/Magento/Customer/Controller/Account/LoginPost.php (depends on Api\AccountManagementInterface)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Magento layered architecture: a product lookup through four layers',
  text: {
    controller: { label: 'Controller\\Product\\View', sub: 'storefront product page' },
    rest: { label: 'GET /V1/products/:sku', sub: 'route in webapi.xml' },
    api: { label: 'ProductRepositoryInterface', sub: 'Catalog/Api · service contract' },
    repo: { label: 'ProductRepository', sub: 'Catalog/Model' },
    product: { label: 'Product', sub: 'Catalog/Model · data + rules' },
    resource: { label: 'ResourceModel\\Product', sub: 'knows the tables' },
    db: { label: 'MySQL', sub: 'catalog_product_entity + EAV' },
  },
  edges: [
    ['controller', 'api'],
    ['rest', 'api'],
    ['api', 'repo'],
    ['repo', 'product'],
    ['repo', 'resource'],
    ['product', 'resource'],
    ['resource', 'db'],
  ],
  wide: {
    viewBox: '0 0 1000 470',
    groups: {
      presentation: { x: 10, y: 8, w: 980, h: 108, label: 'Presentation' },
      service: { x: 10, y: 124, w: 980, h: 108, label: 'Service' },
      domain: { x: 10, y: 240, w: 980, h: 108, label: 'Domain' },
      persistence: { x: 10, y: 356, w: 980, h: 108, label: 'Persistence' },
    },
    nodes: {
      controller: { x: 380, y: 72, w: 220 },
      rest: { x: 720, y: 72, w: 210 },
      api: { x: 550, y: 188, w: 250 },
      repo: { x: 380, y: 304, w: 200 },
      product: { x: 720, y: 304, w: 200 },
      resource: { x: 380, y: 420, w: 210 },
      db: { x: 720, y: 420, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 480',
    groups: {
      presentation: { x: 6, y: 6, w: 388, h: 112, label: 'Presentation' },
      service: { x: 6, y: 124, w: 388, h: 112, label: 'Service' },
      domain: { x: 6, y: 242, w: 388, h: 112, label: 'Domain' },
      persistence: { x: 6, y: 360, w: 388, h: 112, label: 'Persistence' },
    },
    nodes: {
      controller: { x: 102, y: 76, w: 186, h: 52 },
      rest: { x: 298, y: 76, w: 186, h: 52 },
      api: { x: 200, y: 194, w: 250, h: 52 },
      repo: { x: 102, y: 312, w: 186, h: 52 },
      product: { x: 298, y: 312, w: 186, h: 52 },
      resource: { x: 102, y: 430, w: 186, h: 52 },
      db: { x: 298, y: 430, w: 186, h: 52 },
    },
  },
});

const all = ['controller', 'rest', 'api', 'repo', 'product', 'resource', 'db'];

export const layeredArchitecture: Lesson<FlowState> = {
  id: 'layered-architecture',
  title: 'The Layered Architecture',
  summary:
    'Follow one product lookup through the four layers Magento is organised in: presentation, service, domain and persistence.',
  minutes: 6,
  learn: [
    'What lives in each of the four layers',
    'Why the storefront and the web API share one service layer',
    'What a service contract is and how di.xml binds it',
    'How models and resource models split domain from persistence',
    'Which layer your own code should depend on',
  ],
  ...flow,
  steps: [
    {
      title: 'Four layers, one lookup',
      kind: 'Concept',
      body: [
        'Adobe describes Magento as four layers: **presentation**, **service**, **domain** and **persistence**. They are a convention, not separate packages: a module such as `Magento_Catalog` has code in all four.',
        'We will follow one task, loading a product by SKU, from the client-facing layer down to the database.',
      ],
      scene: { active: [] },
    },
    {
      title: 'Presentation',
      kind: 'Flow',
      body: [
        'Everything that faces a client: controllers, blocks, layout XML and templates for the storefront and admin, plus the REST, SOAP and GraphQL entry points.',
        'Two clients want the same product: the storefront product page (`Catalog\\Controller\\Product\\View`) and a REST call to `GET /V1/products/:sku`. Neither should hold business logic.',
      ],
      scene: { active: ['controller', 'rest'], groups: ['presentation'] },
    },
    {
      title: 'Service layer',
      kind: 'Code',
      body: [
        'Both paths meet at `Magento\\Catalog\\Api\\ProductRepositoryInterface`. The product page gets there through `Catalog\\Helper\\Product::initProduct()`, which calls `getById()`; the REST route is declared in `etc/webapi.xml` and calls `get()`.',
        'Because the web API maps URLs straight onto these interfaces, a module\'s `Api/` folder is its public surface.',
      ],
      scene: { active: ['controller', 'rest', 'api'], groups: ['service'] },
      code: {
        file: 'Magento/Catalog/etc/webapi.xml (excerpt)',
        lang: 'xml',
        snippet: `<route url="/V1/products/:sku" method="GET">
    <service class="Magento\\Catalog\\Api\\ProductRepositoryInterface" method="get"/>
    <resources>
        <resource ref="Magento_Catalog::products" />
    </resources>
</route>`,
        focus: [1, 2],
      },
      learn: 1,
    },
    {
      title: 'Service contracts',
      kind: 'Code',
      body: [
        'A **service contract** is an interface in a module\'s `Api/` folder, with its data interfaces in `Api/Data/`. Callers type-hint the interface and `di.xml` decides which class they receive.',
        'For `ProductRepositoryInterface` that class is `Magento\\Catalog\\Model\\ProductRepository`. Replacing or wrapping it never touches the callers.',
      ],
      scene: { active: ['api', 'repo'], groups: ['service'] },
      code: {
        file: 'Magento/Catalog/etc/di.xml (excerpt, reformatted)',
        lang: 'xml',
        snippet: `<preference
    for="Magento\\Catalog\\Api\\ProductRepositoryInterface"
    type="Magento\\Catalog\\Model\\ProductRepository" />`,
        focus: [2, 3],
      },
      learn: 2,
    },
    {
      title: 'Domain layer',
      kind: 'Code',
      body: [
        '`ProductRepository` and the `Product` model live in `Model/`. The model carries the data and the business rules, for example `getPrice()`, `isSalable()` and `getProductUrl()`.',
        'After checking its in-memory cache, `get()` asks the resource model for the entity id of the SKU, creates a fresh `Product` from a factory and loads it.',
      ],
      scene: { active: ['repo', 'product'], groups: ['domain'] },
      code: {
        file: 'ProductRepository::get() (simplified)',
        lang: 'php',
        snippet: `$product = $this->productFactory->create();
$productId = $this->resourceModel->getIdBySku($sku);
if (!$productId) {
    throw new NoSuchEntityException(/* ... */);
}
$product->load($productId);`,
        focus: [1, 2, 6],
      },
    },
    {
      title: 'Persistence layer',
      kind: 'Code',
      body: [
        'The model does not write SQL. In `_construct()` it names its **resource model**, and `load()` and `save()` delegate to it. `ResourceModel\\Product` knows the tables.',
        'For products those are `catalog_product_entity` plus the EAV value tables, which is why a product load costs more than one row read. EAV has its own lesson.',
      ],
      scene: { active: ['product', 'resource', 'db'], groups: ['persistence'] },
      code: {
        file: 'Magento\\Catalog\\Model\\Product (excerpt)',
        lang: 'php',
        snippet: `protected function _construct()
{
    $this->_init(\\Magento\\Catalog\\Model\\ResourceModel\\Product::class);
}`,
        focus: [3],
      },
      learn: 3,
    },
    {
      title: 'Where your code goes',
      kind: 'Concept',
      body: [
        'Keep controllers, blocks and GraphQL resolvers thin: read the request, call a service, return a result. Put rules in services and models, and SQL in resource models.',
        'Depend on other modules\' `Api/` interfaces, as `Customer\\Controller\\Account\\LoginPost` does with `AccountManagementInterface`. Core still injects `Model/` classes and helpers in many places, so treat this as the target, not a description of every file.',
      ],
      scene: { active: ['controller', 'rest', 'api'], groups: ['service'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Presentation → Service → Domain → Persistence.** Controllers and API routes call `Api/` interfaces, `di.xml` binds them to `Model/` classes, and models hand storage to resource models.',
        'Next: how a module is laid out on disk, and how Magento finds it.',
      ],
      scene: { active: all, groups: ['presentation', 'service', 'domain', 'persistence'] },
      learn: 0,
    },
  ],
};
