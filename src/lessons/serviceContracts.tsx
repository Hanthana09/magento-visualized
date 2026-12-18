// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Cms/Api/BlockRepositoryInterface.php (@api; save, getById, getList, delete, deleteById)
//   app/code/Magento/Cms/Api/Data/BlockInterface.php (@api; BLOCK_ID, IDENTIFIER, TITLE... constants and getters),
//     Api/Data/BlockSearchResultsInterface.php
//   app/code/Magento/Cms/etc/di.xml (preferences for BlockInterface and BlockRepositoryInterface;
//     virtualType BlockCollectionProcessor with filters, sorting, pagination processors)
//   app/code/Magento/Cms/Model/BlockRepository.php::getById, getList, save
//   app/code/Magento/Cms/Model/Block.php (extends AbstractModel implements BlockInterface)
//   lib/internal/Magento/Framework/Api/SearchCriteriaBuilder.php (@api; addFilter = one filter group per call,
//     addFilters = one group), Api/SearchCriteria/CollectionProcessor.php,
//     CollectionProcessor/FilterProcessor.php (filters of one group → addFieldToFilter([fields], [conditions]))
//   lib/internal/Magento/Framework/Data/Collection/AbstractDb.php::addFieldToFilter (array of fields → OR)
//   app/code/Magento/Cms/etc/webapi.xml (GET /V1/cmsBlock/:blockId → getById, GET /V1/cmsBlock/search → getList)
//   lib/internal/Magento/Framework/Interception/PluginListGenerator.php, Code/Reader/ClassReader::getParents
//     (plugins declared on an interface are inherited by implementations)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Service contracts for CMS blocks',
  text: {
    caller: { label: 'Your code', sub: 'type-hints the interface' },
    rest: { label: 'REST', sub: 'GET /V1/cmsBlock/:blockId' },
    iface: { label: 'BlockRepositoryInterface', sub: 'getById · getList · save' },
    dataIface: { label: 'BlockInterface', sub: 'Api/Data' },
    criteria: { label: 'SearchCriteria', sub: 'filters · sort · page' },
    impl: { label: 'BlockRepository', sub: 'the implementation' },
    results: { label: 'BlockSearchResults', sub: 'items + total count' },
    processor: { label: 'CollectionProcessor', sub: 'criteria → collection' },
    collection: { label: 'Block\\Collection', sub: 'SQL on cms_block' },
    block: { label: 'Model\\Block', sub: 'implements BlockInterface' },
  },
  edges: [
    ['caller', 'iface'],
    ['rest', 'iface'],
    ['iface', 'impl'],
    ['impl', 'results'],
    ['impl', 'processor'],
    ['criteria', 'processor'],
    ['processor', 'collection'],
    ['collection', 'block'],
    ['dataIface', 'block'],
  ],
  wide: {
    viewBox: '0 0 1000 440',
    groups: {
      api: { x: 255, y: 8, w: 240, h: 424, label: 'Api/  (the contract)' },
      model: { x: 525, y: 8, w: 467, h: 424, label: 'Model/  (the implementation)' },
    },
    nodes: {
      caller: { x: 115, y: 90, w: 190 },
      rest: { x: 115, y: 230, w: 190 },
      iface: { x: 375, y: 90, w: 220 },
      dataIface: { x: 375, y: 370, w: 200 },
      criteria: { x: 375, y: 230, w: 200 },
      impl: { x: 645, y: 90, w: 200 },
      results: { x: 875, y: 90, w: 200 },
      processor: { x: 645, y: 230, w: 200 },
      collection: { x: 645, y: 370, w: 200 },
      block: { x: 875, y: 230, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 500',
    hideEdges: ['impl>results', 'dataIface>block'],
    groups: {
      api: { x: 6, y: 86, w: 190, h: 270, label: 'Api/' },
      model: { x: 204, y: 86, w: 190, h: 408, label: 'Model/' },
    },
    nodes: {
      caller: { x: 101, y: 36, w: 180, h: 44 },
      rest: { x: 299, y: 36, w: 180, h: 44 },
      iface: { x: 101, y: 140, w: 180, h: 50 },
      criteria: { x: 101, y: 220, w: 180, h: 50 },
      dataIface: { x: 101, y: 300, w: 180, h: 50 },
      impl: { x: 299, y: 140, w: 180, h: 50 },
      processor: { x: 299, y: 220, w: 180, h: 50 },
      collection: { x: 299, y: 300, w: 180, h: 50 },
      block: { x: 299, y: 380, w: 180, h: 50 },
      results: { x: 299, y: 450, w: 180, h: 50 },
    },
  },
});

export const serviceContracts: Lesson<FlowState> = {
  id: 'service-contracts',
  title: 'Service Contracts & Repositories',
  summary:
    'The public API of a module: interfaces in Api/, a repository per entity, SearchCriteria for queries, and why other modules and REST talk only to the interfaces.',
  minutes: 7,
  learn: [
    'What belongs in Api/ and what in Model/',
    'The repository methods an entity gets',
    'How SearchCriteria expresses filters',
    'How getList() turns criteria into a collection query',
    'Why contracts matter: plugins, REST and upgrades',
  ],
  ...flow,
  steps: [
    {
      title: 'Program to the interface',
      kind: 'Concept',
      body: [
        'A **service contract** is a set of PHP interfaces a module promises to keep stable. Other modules depend on those interfaces, never on the classes behind them.',
        'We will follow `Magento_Cms` blocks: the same shape exists for products, customers, orders and most other entities.',
      ],
      scene: { active: ['iface', 'dataIface', 'criteria', 'impl'], groups: ['api', 'model'] },
    },
    {
      title: 'Api/ and Model/',
      kind: 'Code',
      body: [
        "`Api/` holds the repository interface, `Api/Data/` the entity's data interface; both are marked `@api`. `Model/` holds the classes that implement them.",
        '`di.xml` binds each interface to its implementation with a preference, exactly the mechanism from the DI chapter.',
      ],
      scene: { active: ['iface', 'dataIface', 'impl', 'block'], groups: ['api', 'model'] },
      code: {
        file: 'Magento/Cms/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<preference for="Magento\\Cms\\Api\\Data\\BlockInterface" type="Magento\\Cms\\Model\\Block" />
<preference for="Magento\\Cms\\Api\\BlockRepositoryInterface" type="Magento\\Cms\\Model\\BlockRepository" />`,
        focus: [1, 2],
      },
      learn: 0,
    },
    {
      title: 'The data interface',
      kind: 'Code',
      body: [
        '`BlockInterface` lists the fields as constants plus a getter and setter each. Callers see only these, not the model\'s generic `getData()`.',
        '`Model\\Block` implements it on top of `AbstractModel`, so the same object works with resource models and collections.',
      ],
      scene: { active: ['dataIface', 'block'], groups: ['api'] },
      code: {
        file: 'Magento\\Cms\\Api\\Data\\BlockInterface (excerpt)',
        lang: 'php',
        snippet: `interface BlockInterface
{
    const BLOCK_ID   = 'block_id';
    const IDENTIFIER = 'identifier';
    const TITLE      = 'title';
    // ...
    public function getIdentifier();
    public function setTitle($title);`,
        focus: [3, 4, 5],
      },
    },
    {
      title: 'The repository',
      kind: 'Code',
      body: [
        'A repository is the collection-like front door for one entity: load by id, search, save, delete. It hides models, resource models and SQL.',
        'Most core entities follow this naming, though some add extra methods (products have `get($sku)`).',
      ],
      scene: { active: ['caller', 'iface'], groups: ['api'] },
      code: {
        file: 'Magento\\Cms\\Api\\BlockRepositoryInterface (excerpt)',
        lang: 'php',
        snippet: `public function save(Data\\BlockInterface $block);
public function getById($blockId);
public function getList(SearchCriteriaInterface $searchCriteria);
public function delete(Data\\BlockInterface $block);
public function deleteById($blockId);`,
        focus: [2, 3],
      },
      learn: 1,
    },
    {
      title: 'getById()',
      kind: 'Code',
      body: [
        'Behind the interface, `getById()` creates an empty model with its factory, has the resource model load it, and throws `NoSuchEntityException` when nothing was found.',
        'Callers get a typed exception instead of an empty object to check.',
      ],
      scene: { active: ['caller', 'iface', 'impl', 'block'], groups: ['model'], packet: 'impl', packetLabel: 'getById(5)' },
      code: {
        file: 'Magento\\Cms\\Model\\BlockRepository::getById()',
        lang: 'php',
        snippet: `$block = $this->blockFactory->create();
$this->resource->load($block, $blockId);
if (!$block->getId()) {
    throw new NoSuchEntityException(__('The CMS block with the "%1" ID doesn\\'t exist.', $blockId));
}
return $block;`,
        focus: [1, 2, 4],
      },
    },
    {
      title: 'SearchCriteria',
      kind: 'Code',
      body: [
        'Queries are described, not written: filters, sort orders and a page. Each `addFilter()` call adds a **filter group**; groups are combined with AND.',
        'Filters inside one group, added together with `addFilters()`, are combined with OR.',
      ],
      scene: { active: ['caller', 'criteria'], groups: ['api'] },
      code: {
        file: 'building criteria (example)',
        lang: 'php',
        snippet: `$criteria = $this->searchCriteriaBuilder
    ->addFilter('is_active', 1)                    // group 1
    ->addFilters([$byTitle, $byIdentifier])        // group 2: either one
    ->setPageSize(20)
    ->create();
$blocks = $this->blockRepository->getList($criteria)->getItems();`,
        focus: [2, 3],
      },
      learn: 2,
    },
    {
      title: 'getList()',
      kind: 'Code',
      body: [
        '`getList()` creates a collection and hands it with the criteria to a `CollectionProcessor`, a virtual type that runs filter, sorting and pagination processors in turn.',
        'It returns a search-results object with the items and the total count from a separate `COUNT(*)` query.',
      ],
      scene: {
        active: ['impl', 'criteria', 'processor', 'collection', 'results'],
        groups: ['model'],
        packet: 'processor',
      },
      code: {
        file: 'Magento/Cms/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<virtualType name="Magento\\Cms\\Model\\Api\\SearchCriteria\\BlockCollectionProcessor"
             type="Magento\\Framework\\Api\\SearchCriteria\\CollectionProcessor">
    <arguments>
        <argument name="processors" xsi:type="array">
            <item name="filters" xsi:type="object">...\\BlockFilterProcessor</item>
            <item name="sorting" xsi:type="object">...\\SortingProcessor</item>
            <item name="pagination" xsi:type="object">...\\PaginationProcessor</item>`,
        focus: [5, 6, 7],
      },
      learn: 3,
    },
    {
      title: 'One contract, many callers',
      kind: 'Code',
      body: [
        '`webapi.xml` exposes the same interface over REST: each route names a service class and method, and the Web API maps JSON or query parameters onto the arguments.',
        'Plugins declared on the interface apply to every implementation, and `@api` marks it as code other modules may rely on. That is the payoff for routing everything through the contract.',
      ],
      scene: { active: ['caller', 'rest', 'iface', 'impl'], packet: 'iface', packetLabel: 'getById' },
      code: {
        file: 'Magento/Cms/etc/webapi.xml (excerpt)',
        lang: 'xml',
        snippet: `<route url="/V1/cmsBlock/:blockId" method="GET">
    <service class="Magento\\Cms\\Api\\BlockRepositoryInterface" method="getById"/>
    <resources>
        <resource ref="Magento_Cms::block"/>
    </resources>
</route>`,
        focus: [1, 2],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Api/** = interfaces (`@api`), **Model/** = implementations bound by preferences. A **repository** per entity, **SearchCriteria** for queries (AND across groups, OR inside one).',
        'Next: the model, resource model and collection the repository uses underneath.',
      ],
      scene: {
        active: ['caller', 'rest', 'iface', 'dataIface', 'criteria', 'impl', 'results', 'processor', 'collection', 'block'],
        groups: ['api', 'model'],
      },
    },
  ],
};
