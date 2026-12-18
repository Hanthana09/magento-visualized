// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/*/etc/cache.xml (cache types: config, layout, block_html, collections, reflection, db_ddl,
//     compiled_config, eav, customer_notification, config_integration, config_integration_api,
//     config_webservice, translate, full_page, graphql_query_resolver_result)
//   app/code/Magento/Backend/Console/Command/CacheCleanCommand.php, CacheFlushCommand.php
//   app/code/Magento/Catalog/Model/Product.php (CACHE_TAG = 'cat_p', getIdentities)
//   lib/internal/Magento/Framework/Model/AbstractModel.php (afterSave, afterDelete dispatch clean_cache_by_tags)
//   app/code/Magento/PageCache/Model/Config.php (BUILT_IN = 1, VARNISH = 2, system/full_page_cache/*)
//   app/code/Magento/PageCache/Model/Layout/LayoutPlugin.php (public headers; X-Magento-Tags from block
//     identities, ESI blocks skipped under Varnish)
//   lib/internal/Magento/Framework/View/Layout.php::isCacheable (any block with cacheable="false")
//   app/code/Magento/PageCache/Observer/ProcessLayoutRenderElement.php (block ttl + Varnish → <esi:include>
//     to page_cache/block/esi)
//   app/code/Magento/CacheInvalidate/etc/events.xml, Observer/InvalidateVarnishObserver.php,
//     Model/PurgeCache.php (PURGE with X-Magento-Tags-Pattern)
//   lib/internal/Magento/Framework/App/Http/Context.php::getVaryString (sha256 of context data + crypt key),
//     App/Response/Http.php (X-Magento-Vary cookie), app/code/Magento/Customer/Model/Context.php
//     (customer_group, customer_logged_in)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Application cache, full page cache, Varnish and purging',
  text: {
    browser: { label: 'Browser', sub: 'GET /basic-tee.html' },
    varnish: { label: 'Varnish', sub: 'or the built-in FPC' },
    magento: { label: 'Magento', sub: 'renders on a miss' },
    types: { label: 'Cache types', sub: 'config · layout · block_html …' },
    private: { label: 'Private content', sub: 'customer-data sections' },
    page: { label: 'Cached page', sub: 'X-Magento-Tags: cat_p_42,…' },
    esi: { label: 'ESI block', sub: '<esi:include src=…>' },
    purge: { label: 'PURGE request', sub: 'X-Magento-Tags-Pattern' },
    save: { label: 'Product 42 saved', sub: 'clean_cache_by_tags' },
  },
  edges: [
    ['browser', 'varnish'],
    ['varnish', 'magento'],
    ['magento', 'types'],
    ['varnish', 'page'],
    ['magento', 'esi'],
    ['browser', 'private'],
    ['save', 'purge'],
    ['purge', 'page'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    nodes: {
      browser: { x: 110, y: 64, w: 200 },
      varnish: { x: 360, y: 64, w: 200 },
      magento: { x: 620, y: 64, w: 200 },
      types: { x: 870, y: 64, w: 210 },
      private: { x: 110, y: 200, w: 200 },
      page: { x: 360, y: 200, w: 230 },
      esi: { x: 620, y: 200, w: 200 },
      purge: { x: 360, y: 330, w: 210 },
      save: { x: 620, y: 330, w: 210 },
    },
  },
  narrow: {
    viewBox: '0 0 400 430',
    hideEdges: ['varnish>page'],
    nodes: {
      browser: { x: 104, y: 36, w: 186, h: 46 },
      varnish: { x: 296, y: 36, w: 186, h: 46 },
      private: { x: 104, y: 120, w: 186, h: 46 },
      magento: { x: 296, y: 120, w: 186, h: 46 },
      types: { x: 104, y: 210, w: 186, h: 46 },
      esi: { x: 296, y: 210, w: 186, h: 46 },
      page: { x: 104, y: 300, w: 200, h: 46 },
      purge: { x: 104, y: 390, w: 186, h: 46 },
      save: { x: 296, y: 390, w: 186, h: 46 },
    },
  },
});

export const caching: Lesson<FlowState> = {
  id: 'caching',
  title: 'Caching, Full Page Cache & Varnish',
  summary:
    'The two cache layers: application cache types inside Magento and the full page cache in front of it, and how cache tags, private content, ESI and purges keep them correct.',
  minutes: 8,
  learn: [
    'Cache types, and what cache:clean and cache:flush do',
    'How cache tags let Magento clear exactly what changed',
    'How the full page cache stores and serves whole pages',
    'How customer-specific content stays out of cached pages',
    'How Varnish, ESI blocks and purge requests work',
  ],
  ...flow,
  steps: [
    {
      title: 'Two layers',
      kind: 'Concept',
      body: [
        "Magento caches at two levels. Inside the application, **cache types** store merged configuration, layouts, block HTML and more. In front of it, the **full page cache** stores whole HTML pages.",
        "A full-page hit never reaches PHP's request handling at all when Varnish serves it; that is where most storefront speed comes from.",
      ],
      scene: { active: ['varnish', 'magento', 'types', 'page'] },
    },
    {
      title: 'Cache types',
      kind: 'Code',
      body: [
        'Modules declare cache types in `etc/cache.xml`: `config`, `layout`, `block_html`, `collections`, `eav`, `translate`, `full_page` and others. Each can be enabled or disabled on its own.',
        '`cache:clean` removes the entries of the given types; `cache:flush` empties the whole storage those types use, including anything else stored there.',
      ],
      scene: { active: ['magento', 'types'] },
      code: {
        file: 'shell',
        lang: 'js',
        snippet: `bin/magento cache:status
bin/magento cache:clean config layout    # entries of these types
bin/magento cache:flush                  # the whole cache storage`,
        focus: [2, 3],
      },
      learn: 0,
    },
    {
      title: 'Cache tags',
      kind: 'Code',
      body: [
        "Every cache entry is saved with **tags** naming the data it was built from. Models report theirs through `IdentityInterface::getIdentities()`: product 42 is `cat_p_42`, and a status change also tags its categories.",
        'When a model is saved or deleted, `AbstractModel` dispatches `clean_cache_by_tags` with it, and every entry carrying those tags is removed. Nothing else is touched.',
      ],
      scene: { active: ['save', 'types'], packet: 'save', packetLabel: 'cat_p_42' },
      code: {
        file: 'Magento\\Catalog\\Model\\Product::getIdentities() (excerpt)',
        lang: 'php',
        snippet: `public const CACHE_TAG = 'cat_p';

public function getIdentities()
{
    $identities = [self::CACHE_TAG . '_' . $this->getId()];
    // + category tags when status, stock or categories changed`,
        focus: [5],
      },
      learn: 1,
    },
    {
      title: 'Full page cache',
      kind: 'Code',
      body: [
        "The full page cache is either **built-in** (pages stored in Magento's own cache backend) or **Varnish**, chosen in Stores > Configuration > Advanced > System.",
        'On a cacheable page Magento sends public cache headers and an `X-Magento-Tags` header listing the identities of every block on the page, so the page can later be invalidated by tag.',
      ],
      scene: { active: ['browser', 'varnish', 'magento', 'page'], packet: 'page' },
      code: {
        file: 'Magento\\PageCache\\Model\\Layout\\LayoutPlugin::afterGetOutput() (simplified)',
        lang: 'php',
        snippet: `foreach ($subject->getAllBlocks() as $block) {
    if ($block instanceof IdentityInterface) {
        $tags[] = $block->getIdentities();
    }
}
$this->response->setHeader('X-Magento-Tags', implode(',', array_unique(array_merge([], ...$tags))));`,
        focus: [3, 6],
      },
      learn: 2,
    },
    {
      title: 'One block can opt out',
      kind: 'Code',
      body: [
        'If **any** block in the merged layout has `cacheable="false"`, the whole page is uncacheable: no public headers, no full-page hit, ever.',
        'That makes a stray `cacheable="false"` in a block added to every page one of the most expensive mistakes in Magento.',
      ],
      scene: { active: ['magento', 'page'], miss: ['page'] },
      code: {
        file: 'Magento\\Framework\\View\\Layout::isCacheable() (excerpt)',
        lang: 'php',
        snippet: `$elements = $this->getXml()->xpath('//' . Element::TYPE_BLOCK . '[@cacheable="false"]');`,
        focus: [1],
      },
    },
    {
      title: 'Private content',
      kind: 'Concept',
      body: [
        'A cached page is shared by everyone, so it holds no customer-specific HTML. The minicart, welcome message and similar parts are filled in by JavaScript from **customer-data sections**, loaded separately and kept in local storage.',
        'Variants that do change the HTML, such as customer group or login state, go into the `X-Magento-Vary` cookie: a hash of the request context that becomes part of the cache key.',
      ],
      scene: { active: ['browser', 'private', 'page'] },
      learn: 3,
    },
    {
      title: 'ESI blocks',
      kind: 'Code',
      body: [
        'With Varnish, a block that has a `ttl` in layout is rendered as an `<esi:include>` tag instead of HTML. Varnish fetches it from `page_cache/block/esi` and caches it with its own lifetime.',
        'Core uses this for blocks shared by every page, such as the top navigation, so they can expire independently of the page around them.',
      ],
      scene: { active: ['varnish', 'magento', 'esi', 'page'], packet: 'esi' },
      code: {
        file: 'Magento\\PageCache\\Observer\\ProcessLayoutRenderElement::_wrapEsi() (simplified)',
        lang: 'php',
        snippet: `$url = $block->getUrl('page_cache/block/esi', [
    'blocks' => $this->jsonSerializer->serialize([$block->getNameInLayout()]),
    'handles' => /* the page's handles */,
]);
return sprintf('<esi:include src="%s" />', $url);`,
        focus: [1, 5],
      },
      learn: 4,
    },
    {
      title: 'Purging',
      kind: 'Code',
      body: [
        "When product 42 is saved, `clean_cache_by_tags` also reaches the Varnish observer. It sends a `PURGE` request whose `X-Magento-Tags-Pattern` header is a regex over the page tags, and Varnish evicts every page tagged `cat_p_42`.",
        'With the built-in cache the same tags are cleaned from Magento\'s storage directly.',
      ],
      scene: { active: ['save', 'purge', 'page', 'varnish'], packet: 'purge' },
      code: {
        file: 'Magento\\CacheInvalidate\\Observer\\InvalidateVarnishObserver::execute() (simplified)',
        lang: 'php',
        snippet: `$pattern = '((^|,)%s(,|$))';
foreach ($this->tagResolver->getTags($object) as $tag) {
    $tags[] = sprintf($pattern, $tag);
}
$this->purgeCache->sendPurgeRequest(array_unique($tags));`,
        focus: [1, 5],
      },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Cache types** inside, **full page cache** in front. Everything is **tagged** with model identities, so a save cleans exactly what it touched, down to a Varnish **PURGE**. Personal data comes from **customer-data** sections, and **ESI** gives shared blocks their own lifetime.',
        'Next: work that runs outside the request: message queues and cron.',
      ],
      scene: { active: ['browser', 'varnish', 'magento', 'types', 'private', 'page', 'esi', 'purge', 'save'] },
    },
  ],
};
