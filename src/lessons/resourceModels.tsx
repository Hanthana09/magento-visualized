// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/Model/Group.php (_init(ResourceModel\Group::class), _eventPrefix = 'customer_group')
//   app/code/Magento/Customer/Model/ResourceModel/Group.php (_init('customer_group', 'customer_group_id'),
//     _initUniqueFields: customer_group_code, _beforeSave truncates the code, _afterSave)
//   app/code/Magento/Customer/Model/ResourceModel/Group/Collection.php (_init(Model, ResourceModel))
//   app/code/Magento/Customer/Model/ResourceModel/GroupRepository.php::save (groupResourceModel->save)
//   app/code/Magento/Cms/Model/ResourceModel/Block.php (overrides load/save/delete with the EntityManager)
//   lib/internal/Magento/Framework/Model/ResourceModel/Db/AbstractDb.php::save (transaction, isModified,
//     beforeSave, _beforeSave, insert or update, processAfterSaves → afterSave, commit with afterCommitCallback)
//   lib/internal/Magento/Framework/Model/AbstractModel.php (save()/load()/delete() @deprecated 100.1.0;
//     beforeSave, afterCommitCallback dispatch model_* and <prefix>_* events)
//   lib/internal/Magento/Framework/Data/Collection.php (getItems, getIterator, count call load())
//   lib/internal/Magento/Framework/Data/Collection/AbstractDb.php::load (_renderFilters, _renderOrders,
//     _renderLimit), getSize, getSelectCountSql (COUNT(*), resets ORDER, LIMIT and COLUMNS)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Model, resource model and collection for customer groups',
  text: {
    repo: { label: 'GroupRepository', sub: 'or any caller' },
    model: { label: 'Model\\Group', sub: 'data + behaviour' },
    events: { label: 'Event\\Manager', sub: 'customer_group_save_*' },
    resource: { label: 'ResourceModel\\Group', sub: 'customer_group_id' },
    collection: { label: 'Group\\Collection', sub: 'many rows → models' },
    db: { label: 'customer_group', sub: 'MySQL table' },
  },
  edges: [
    ['repo', 'model'],
    ['repo', 'resource'],
    ['repo', 'collection'],
    ['model', 'events'],
    ['resource', 'db'],
    ['collection', 'db'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      repo: { x: 130, y: 210, w: 200 },
      model: { x: 450, y: 70, w: 220 },
      events: { x: 800, y: 70, w: 210 },
      resource: { x: 450, y: 210, w: 220 },
      collection: { x: 450, y: 350, w: 220 },
      db: { x: 800, y: 280, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 300',
    hideEdges: ['repo>collection'],
    nodes: {
      repo: { x: 104, y: 40, w: 186, h: 48 },
      model: { x: 296, y: 40, w: 186, h: 48 },
      resource: { x: 104, y: 150, w: 186, h: 48 },
      events: { x: 296, y: 150, w: 186, h: 48 },
      collection: { x: 104, y: 260, w: 186, h: 48 },
      db: { x: 296, y: 260, w: 186, h: 48 },
    },
  },
});

export const resourceModels: Lesson<FlowState> = {
  id: 'resource-models',
  title: 'Models, Resource Models & Collections',
  summary:
    'The three classes behind most entities: a model that holds data, a resource model that talks to one table, and a collection that loads many rows lazily.',
  minutes: 7,
  learn: [
    'The three classes behind each entity',
    'How a resource model maps a model to a table',
    'What happens inside save()',
    'Why $model->save() and load() are deprecated',
    'How collections build and run their queries',
  ],
  ...flow,
  steps: [
    {
      title: 'Three classes per entity',
      kind: 'Concept',
      body: [
        "Under a repository sit three classes: a **model** (one row's data), a **resource model** (reads and writes one table) and a **collection** (a query over many rows that yields models).",
        'We follow customer groups (General, Wholesale, Retailer), stored in the `customer_group` table.',
      ],
      scene: { active: ['model', 'resource', 'collection'] },
      learn: 0,
    },
    {
      title: 'The model',
      kind: 'Code',
      body: [
        'A model is a data bag (`getData()`, `setData()`, magic getters) plus business behaviour. `_init()` names its resource model.',
        "`_eventPrefix` names the events it fires on load, save and delete: here `customer_group_save_before`, `customer_group_save_after` and so on.",
      ],
      scene: { active: ['model', 'events'] },
      code: {
        file: 'Magento\\Customer\\Model\\Group (excerpt)',
        lang: 'php',
        snippet: `class Group extends \\Magento\\Framework\\Model\\AbstractModel
{
    protected $_eventPrefix = 'customer_group';

    protected function _construct()
    {
        $this->_init(\\Magento\\Customer\\Model\\ResourceModel\\Group::class);
    }`,
        focus: [3, 7],
      },
    },
    {
      title: 'The resource model',
      kind: 'Code',
      body: [
        'A resource model extends `Db\\AbstractDb` and knows one main table and its primary key. It loads a row into a model and writes a model back.',
        "Module-specific work goes in hooks: the group's `_beforeSave()` trims the code to 32 characters, and `_initUniqueFields()` makes `save()` reject a duplicate `customer_group_code`.",
      ],
      scene: { active: ['resource', 'db'] },
      code: {
        file: 'Magento\\Customer\\Model\\ResourceModel\\Group::_construct()',
        lang: 'php',
        snippet: `protected function _construct()
{
    $this->_init('customer_group', 'customer_group_id');
}`,
        focus: [3],
      },
      learn: 1,
    },
    {
      title: 'Inside save()',
      kind: 'Code',
      body: [
        "`save()` opens a transaction. An unchanged model is skipped; otherwise the model's `beforeSave()` fires `_save_before` events, the row is inserted or updated, `afterSave()` fires `_save_after`, and the transaction commits.",
        '`_save_commit_after` events wait until the commit. Some resource models replace all of this: CMS blocks and pages save through the EntityManager instead.',
      ],
      scene: { active: ['repo', 'resource', 'model', 'events', 'db'], packet: 'resource', packetLabel: 'save()' },
      code: {
        file: 'Magento\\Framework\\Model\\ResourceModel\\Db\\AbstractDb::save() (simplified)',
        lang: 'php',
        snippet: `$this->beginTransaction();
if (!$this->isModified($object)) { $this->commit(); return $this; }
$object->beforeSave();
$this->_beforeSave($object);
$this->isObjectNotNew($object) ? $this->updateObject($object) : $this->saveNewObject($object);
$this->processAfterSaves($object);       // _afterSave() + $object->afterSave()
$this->addCommitCallback([$object, 'afterCommitCallback'])->commit();`,
        focus: [1, 5, 7],
      },
      learn: 2,
    },
    {
      title: '$model->save() is deprecated',
      kind: 'Code',
      body: [
        "Models still have `load()`, `save()` and `delete()`, but they only forward to the resource model and have been deprecated since 2.1.",
        'Use the repository when one exists, otherwise inject the resource model and call `$resource->save($model)` yourself.',
      ],
      scene: { active: ['repo', 'resource', 'model'], miss: ['collection'] },
      code: {
        file: 'Magento\\Framework\\Model\\AbstractModel::save() (excerpt)',
        lang: 'php',
        snippet: `/**
 * @deprecated 100.1.0 because entities must not be responsible for their own persistence.
 */
public function save()
{
    $this->_getResource()->save($this);
    return $this;
}`,
        focus: [2, 6],
      },
      learn: 3,
    },
    {
      title: 'Collections are lazy',
      kind: 'Code',
      body: [
        'A collection wraps a SELECT on the main table. `addFieldToFilter()`, `setOrder()` and `setPageSize()` only change that select; nothing runs yet.',
        'The query runs on first use: `getItems()`, `foreach`, or `count()` all call `load()`, which renders filters, order and limit, then turns each row into a model.',
      ],
      scene: { active: ['repo', 'collection', 'db'], packet: 'collection', packetLabel: 'load()' },
      code: {
        file: 'using a collection (example)',
        lang: 'php',
        snippet: `$collection = $this->groupCollectionFactory->create();
$collection->addFieldToFilter('tax_class_id', 3)
    ->setOrder('customer_group_code', 'ASC')
    ->setPageSize(10);              // no SQL yet
foreach ($collection as $group) {   // load(): SELECT ... LIMIT 10
    echo $group->getCode();
}`,
        focus: [4, 5],
      },
      learn: 4,
    },
    {
      title: 'getSize() vs count()',
      kind: 'Code',
      body: [
        '`count()` loads the page and counts the models in it. `getSize()` runs a separate query: a copy of the select with ORDER, LIMIT and columns removed, counting every matching row.',
        'That is how a grid shows "page 1 of 40" without loading 40 pages.',
      ],
      scene: { active: ['collection', 'db'] },
      code: {
        file: 'Magento\\Framework\\Data\\Collection\\AbstractDb::getSelectCountSql() (simplified)',
        lang: 'php',
        snippet: `$countSelect = clone $this->getSelect();
$countSelect->reset(Select::ORDER);
$countSelect->reset(Select::LIMIT_COUNT);
$countSelect->reset(Select::LIMIT_OFFSET);
$countSelect->reset(Select::COLUMNS);
$countSelect->columns(new \\Zend_Db_Expr('COUNT(*)'));`,
        focus: [6],
      },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Model** = data and events, **resource model** = one table in a transaction, **collection** = a lazy SELECT that yields models. Repositories wrap all three.',
        'Next: how tables like `customer_group` are declared in `db_schema.xml`.',
      ],
      scene: { active: ['repo', 'model', 'events', 'resource', 'collection', 'db'] },
    },
  ],
};
