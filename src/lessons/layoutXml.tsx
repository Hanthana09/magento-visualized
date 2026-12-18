// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   lib/internal/Magento/Framework/View/Result/Page.php::initLayout (handles 'default' + full action name),
//     addPageLayoutHandles, render (layout output into the page template)
//   lib/internal/Magento/Framework/View/Result/Layout.php::getDefaultLayoutHandle (lower-cased full action name)
//   app/code/Magento/Catalog/Helper/Product/View.php::initProductLayout (type, id and sku handles)
//   lib/internal/Magento/Framework/View/Model/Layout/Merge.php::_loadFileLayoutUpdatesXml (layout files of all
//     modules and the theme), _fetchPackageLayoutUpdates (files whose id is the handle)
//   app/code/Magento/Theme/view/base/page_layout/empty.xml (root, page.wrapper, main.content, columns, main),
//     view/frontend/page_layout/1column.xml (<update handle="empty"/>), view/frontend/layout/default.xml (content)
//   app/code/Magento/Catalog/view/frontend/layout/catalog_product_view.xml (layout="1column", product.info.main,
//     product.info, product.info.addtocart)
//   lib/internal/Magento/Framework/View/Layout/Reader/Block.php, Reader/Container.php (remove), Reader/Move.php
//   lib/internal/Magento/Framework/View/Element/Template.php::_toHtml, fetchView
//   lib/internal/Magento/Framework/View/TemplateEngine/Php.php::render (include with $block in scope),
//     app/etc/di.xml (blockVariables: escaper, secureRenderer, localeFormatter)
//   app/code/Magento/Catalog/view/frontend/templates/product/view/addtocart.phtml
//   lib/internal/Magento/Framework/View/Layout.php::generateElements, addToOutputRootContainers, getOutput
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'From layout handles to rendered blocks on the product page',
  text: {
    controller: { label: 'Product view action', sub: 'returns a result Page' },
    handles: { label: 'Layout handles', sub: 'default · catalog_product_view …' },
    files: { label: 'Layout XML files', sub: 'every module + the theme' },
    merged: { label: 'Merged layout', sub: 'one XML tree' },
    pageLayout: { label: 'Page layout', sub: '1column → empty' },
    content: { label: 'content', sub: 'container' },
    infoMain: { label: 'product.info.main', sub: 'container · <div>' },
    info: { label: 'product.info', sub: 'block · form.phtml' },
    addtocart: { label: 'product.info.addtocart', sub: 'block' },
    template: { label: 'addtocart.phtml', sub: 'template' },
  },
  edges: [
    ['controller', 'handles'],
    ['handles', 'files'],
    ['files', 'merged'],
    ['merged', 'pageLayout'],
    ['pageLayout', 'content'],
    ['content', 'infoMain'],
    ['infoMain', 'info'],
    ['info', 'addtocart'],
    ['addtocart', 'template'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: { tree: { x: 225, y: 140, w: 770, h: 250, label: 'page structure' } },
    nodes: {
      controller: { x: 110, y: 60, w: 190 },
      handles: { x: 345, y: 60, w: 220 },
      files: { x: 590, y: 60, w: 210 },
      merged: { x: 840, y: 60, w: 190 },
      pageLayout: { x: 840, y: 200, w: 190 },
      content: { x: 590, y: 200, w: 200 },
      infoMain: { x: 345, y: 200, w: 210 },
      info: { x: 345, y: 330, w: 210 },
      addtocart: { x: 590, y: 330, w: 220 },
      template: { x: 840, y: 330, w: 190 },
    },
  },
  narrow: {
    viewBox: '0 0 400 440',
    groups: { tree: { x: 6, y: 168, w: 388, h: 266, label: 'page structure' } },
    nodes: {
      controller: { x: 104, y: 36, w: 186, h: 46 },
      handles: { x: 296, y: 36, w: 186, h: 46 },
      merged: { x: 104, y: 116, w: 186, h: 46 },
      files: { x: 296, y: 116, w: 186, h: 46 },
      pageLayout: { x: 104, y: 216, w: 186, h: 46 },
      content: { x: 296, y: 216, w: 186, h: 46 },
      info: { x: 104, y: 306, w: 186, h: 46 },
      infoMain: { x: 296, y: 306, w: 186, h: 46 },
      addtocart: { x: 104, y: 396, w: 186, h: 46 },
      template: { x: 296, y: 396, w: 186, h: 46 },
    },
  },
});

export const layoutXml: Lesson<FlowState> = {
  id: 'layout-xml',
  title: 'Layout XML, Blocks & Templates',
  summary:
    'How Magento builds a page: handles pick layout XML files, the merged XML becomes a tree of containers and blocks, and each block renders a PHTML template.',
  minutes: 8,
  learn: [
    'How a request picks its layout handles',
    'How layout XML files are merged per handle',
    'Containers versus blocks',
    "How to change another module's layout",
    'How a block renders its template',
  ],
  ...flow,
  steps: [
    {
      title: 'Pages are assembled',
      kind: 'Concept',
      body: [
        'A Magento controller rarely renders HTML itself. It returns a result **Page**, and the page is assembled from XML that any module or theme can contribute to.',
        'We follow the product page: from the action, to the layout XML, to the add-to-cart button\'s template.',
      ],
      scene: { active: ['controller', 'handles', 'merged', 'template'] },
    },
    {
      title: 'Handles',
      kind: 'Code',
      body: [
        'A **handle** names a set of layout instructions. Every page gets `default` plus its full action name: the product page is `catalog_product_view` (route, controller, action).',
        'The product helper adds narrower ones such as `catalog_product_view_type_simple` and `catalog_product_view_id_42`, so you can target one product type or one product.',
      ],
      scene: { active: ['controller', 'handles'], packet: 'handles', packetLabel: 'catalog_product_view' },
      code: {
        file: 'Magento\\Catalog\\Helper\\Product\\View::initProductLayout() (excerpt)',
        lang: 'php',
        snippet: `$resultPage->addPageLayoutHandles(['type' => $product->getTypeId()], null, false);
$resultPage->addPageLayoutHandles(['id' => $product->getId(), 'sku' => $urlSafeSku]);`,
        focus: [1, 2],
      },
      learn: 0,
    },
    {
      title: 'Merging the files',
      kind: 'Flow',
      body: [
        'Layout files are named after handles: `view/frontend/layout/catalog_product_view.xml`. Magento collects the files for every handle from **all** modules and the active theme, and merges them into one XML tree.',
        'So `Magento_Catalog` declares the product page, and `Magento_Review`, `Magento_Wishlist` or your module add to it from their own files.',
      ],
      scene: { active: ['handles', 'files', 'merged'], packet: 'merged' },
      learn: 1,
    },
    {
      title: 'The page layout',
      kind: 'Code',
      body: [
        '`<page layout="1column">` chooses a **page layout**: a skeleton of containers. `1column.xml` pulls in `empty.xml`, which declares `root`, `page.wrapper`, `main.content`, `columns` and `main`.',
        '`Magento_Theme`\'s `default.xml` adds `content` inside `main`, and product page blocks go there.',
      ],
      scene: { active: ['merged', 'pageLayout', 'content'], groups: ['tree'] },
      code: {
        file: 'Magento/Catalog/view/frontend/layout/catalog_product_view.xml (excerpt)',
        lang: 'xml',
        snippet: `<page layout="1column" xsi:noNamespaceSchemaLocation="urn:magento:framework:View/Layout/etc/page_configuration.xsd">
    <body>
        <referenceContainer name="content">
            <container name="product.info.main" htmlTag="div" htmlClass="product-info-main">`,
        focus: [1, 3],
      },
    },
    {
      title: 'Containers and blocks',
      kind: 'Code',
      body: [
        'A **container** has no PHP class: it renders its children, optionally wrapped in an `htmlTag`. A **block** is a PHP object, usually a `Template`, with a template file; its children render only where its template asks.',
        'Every element has a unique `name`, which is how other files find it.',
      ],
      scene: { active: ['content', 'infoMain', 'info', 'addtocart'], groups: ['tree'] },
      code: {
        file: 'Magento/Catalog/view/frontend/layout/catalog_product_view.xml (excerpt)',
        lang: 'xml',
        snippet: `<block class="Magento\\Catalog\\Block\\Product\\View" name="product.info"
       template="Magento_Catalog::product/view/form.phtml" after="alert.urls">
    <container name="product.info.form.content" as="product_info_form_content">
        <block class="Magento\\Catalog\\Block\\Product\\View" name="product.info.addtocart"
               as="addtocart" template="Magento_Catalog::product/view/addtocart.phtml"/>
    </container>`,
        focus: [1, 3, 4],
      },
      learn: 2,
    },
    {
      title: 'Changing it from outside',
      kind: 'Code',
      body: [
        'Your module or theme never edits core XML. It adds a file for the same handle and refers to elements by name: add children, change arguments or the template, `move` an element, or `remove` it.',
        'Each instruction is merged in, so several modules can adjust the same page.',
      ],
      scene: { active: ['files', 'merged', 'infoMain', 'info'], groups: ['tree'] },
      code: {
        file: 'Vendor/Module/view/frontend/layout/catalog_product_view.xml (example)',
        lang: 'xml',
        snippet: `<referenceContainer name="product.info.main">
    <block class="Magento\\Framework\\View\\Element\\Template" name="vendor.delivery.note"
           template="Vendor_Module::delivery-note.phtml" after="product.info.price"/>
</referenceContainer>
<move element="product.info.review" destination="content" after="-"/>
<referenceBlock name="product.info.sku" remove="true"/>`,
        focus: [1, 5, 6],
      },
      learn: 3,
    },
    {
      title: 'Templates',
      kind: 'Code',
      body: [
        'A template block renders by `include`-ing its `.phtml` file inside the PHP template engine. `$block` is the block object, and `$escaper` is also in scope; escape everything you print.',
        '`getChildHtml()` renders the block\'s children. Notice the `text/x-magento-init` script at the bottom of this file: that is the JavaScript lesson.',
      ],
      scene: { active: ['addtocart', 'template'], groups: ['tree'], packet: 'template' },
      code: {
        file: 'Magento_Catalog::product/view/addtocart.phtml (simplified)',
        lang: 'phtml',
        snippet: `<?php $_product = $block->getProduct(); ?>
<?php $buttonTitle = __('Add to Cart'); ?>
<?php if ($_product->isSaleable()) :?>
    <button type="submit" title="<?= $block->escapeHtmlAttr($buttonTitle) ?>"
            class="action primary tocart" id="product-addtocart-button" disabled>
        <span><?= $block->escapeHtml($buttonTitle) ?></span>
    </button>
    <?= $block->getChildHtml('', true) ?>`,
        focus: [1, 4, 8],
      },
      learn: 4,
    },
    {
      title: 'Rendering the tree',
      kind: 'Flow',
      body: [
        'Once the merged XML is read, Magento creates the block objects, then renders every top-level container (on a page, `root`) downwards: containers concatenate their children, blocks run their templates.',
        'The result goes into the page\'s HTML shell together with the `<head>` content the layout declared.',
      ],
      scene: { active: ['pageLayout', 'content', 'infoMain', 'info', 'addtocart', 'template'], groups: ['tree'] },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**Handles** (default + full action name + specific ones) → **layout XML** from every module and the theme, merged → a tree of **containers** and **blocks** → **templates** rendered top-down.',
        'Next: the JavaScript side of the page, starting with RequireJS.',
      ],
      scene: {
        active: ['controller', 'handles', 'files', 'merged', 'pageLayout', 'content', 'infoMain', 'info', 'addtocart', 'template'],
        groups: ['tree'],
      },
    },
  ],
};
