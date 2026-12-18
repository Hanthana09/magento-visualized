// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Backend/App/Area/FrontNameResolver.php (default front name from deployment config
//     backend/frontName; optional custom admin path), Backend/etc/adminhtml/routes.xml (router "admin",
//     route adminhtml), Cms/etc/adminhtml/routes.xml (route cms, before="Magento_Backend")
//   app/code/Magento/Backend/etc/adminhtml/di.xml (AbstractAction plugins: adminAuthentication sortOrder 100,
//     adminMassactionKey), Backend/App/Action/Plugin/Authentication.php (aroundDispatch, _openActions)
//   app/code/Magento/Backend/App/AbstractAction.php (ADMIN_RESOURCE = Magento_Backend::admin; dispatch →
//     _isAllowed() → $this->_authorization->isAllowed(static::ADMIN_RESOURCE); 403 + adminhtml_denied),
//     Backend/App/Request/BackendValidator.php (calls _processUrlKeys when the secret key is used),
//     Backend/Setup/ConfigOptionsList.php (CONFIG_PATH_BACKEND_FRONTNAME = 'backend/frontName'),
//     Backend/Model/UrlInterface.php (SECRET_KEY_PARAM_NAME = 'key')
//   app/code/Magento/Cms/Controller/Adminhtml/Page/Index.php (Magento_Cms::page), Edit.php (Magento_Cms::save)
//   app/code/Magento/Cms/etc/acl.xml (Magento_Backend::admin > content > content_elements > Magento_Cms::page)
//   app/code/Magento/Cms/etc/adminhtml/menu.xml (Magento_Cms::cms_page, action cms/page, resource Magento_Cms::page)
//   app/code/Magento/Authorization/etc/db_schema.xml (authorization_role, authorization_rule)
//   app/code/Magento/Cms/view/adminhtml/layout/cms_page_index.xml (uiComponent cms_page_listing),
//     view/adminhtml/ui_component/cms_page_listing.xml (dataSource, aclResource Magento_Cms::page, columns)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'An admin request: route, login, ACL check, menu and UI listing',
  text: {
    request: { label: '/admin/cms/page/', sub: 'key/…hash…/' },
    router: { label: 'Admin router', sub: 'area adminhtml' },
    auth: { label: 'Authentication plugin', sub: 'logged in? else login page' },
    controller: { label: 'Page\\Index', sub: 'needs Magento_Cms::page' },
    acl: { label: 'acl.xml tree', sub: 'resources + role rules' },
    menu: { label: 'menu.xml', sub: 'Content > Pages' },
    layout: { label: 'cms_page_index.xml', sub: '<uiComponent>' },
    listing: { label: 'cms_page_listing', sub: 'grid: data source + columns' },
  },
  edges: [
    ['request', 'router'],
    ['router', 'auth'],
    ['auth', 'controller'],
    ['controller', 'acl'],
    ['menu', 'acl'],
    ['controller', 'layout'],
    ['layout', 'listing'],
    ['listing', 'acl'],
  ],
  wide: {
    viewBox: '0 0 1000 390',
    nodes: {
      request: { x: 120, y: 64, w: 200 },
      router: { x: 365, y: 64, w: 190 },
      auth: { x: 615, y: 64, w: 230 },
      controller: { x: 870, y: 64, w: 230 },
      acl: { x: 615, y: 200, w: 210 },
      menu: { x: 365, y: 200, w: 190 },
      layout: { x: 870, y: 200, w: 210 },
      listing: { x: 870, y: 330, w: 220 },
    },
  },
  narrow: {
    viewBox: '0 0 400 420',
    hideEdges: ['listing>acl'],
    nodes: {
      request: { x: 98, y: 36, w: 176, h: 46 },
      router: { x: 302, y: 36, w: 176, h: 46 },
      auth: { x: 302, y: 124, w: 176, h: 46 },
      controller: { x: 98, y: 124, w: 176, h: 50 },
      acl: { x: 98, y: 230, w: 176, h: 46 },
      menu: { x: 302, y: 230, w: 176, h: 46 },
      layout: { x: 98, y: 320, w: 176, h: 46 },
      listing: { x: 302, y: 380, w: 176, h: 46 },
    },
  },
});

export const aclAdmin: Lesson<FlowState> = {
  id: 'acl-admin',
  title: 'Admin, ACL & UI Listings',
  summary:
    'What happens on an admin request: the admin route and secret key, login, the ACL check on every controller, menus filtered by role, and the UI listing that draws the grid.',
  minutes: 7,
  learn: [
    'How admin URLs and routes work',
    'How login and secret URL keys protect every admin request',
    'How acl.xml and ADMIN_RESOURCE decide who may open a page',
    'How menus and grids respect the same ACL resources',
    'How an admin page puts a UI listing on screen',
  ],
  ...flow,
  steps: [
    {
      title: 'The admin is an area',
      kind: 'Concept',
      body: [
        'The admin is the `adminhtml` area with its own router, layout, theme and DI configuration. Every admin page follows the same path: route, login check, permission check, then a layout that usually holds a UI component.',
        'This lesson follows one click: Content > Pages.',
      ],
      scene: { active: ['request', 'router', 'auth', 'controller', 'layout'] },
    },
    {
      title: 'Admin routes',
      kind: 'Code',
      body: [
        "The first URL segment is the admin front name from `env.php` (`backend/frontName`), unless a custom admin path is configured. Modules add admin controllers by registering a route under the `admin` router in `etc/adminhtml/routes.xml`.",
        "So `/<admin>/cms/page/index` reaches `Magento\\Cms\\Controller\\Adminhtml\\Page\\Index`. Admin URLs also carry a `key/<hash>/` segment, checked against the session to stop cross-site request forgery.",
      ],
      scene: { active: ['request', 'router'], packet: 'router' },
      code: {
        file: 'Magento/Cms/etc/adminhtml/routes.xml (excerpt)',
        lang: 'xml',
        snippet: `<router id="admin">
    <route id="cms" frontName="cms">
        <module name="Magento_Cms" before="Magento_Backend" />
    </route>
</router>`,
        focus: [1, 2],
      },
      learn: 0,
    },
    {
      title: 'Login first',
      kind: 'Concept',
      body: [
        'Every admin controller extends `Magento\\Backend\\App\\AbstractAction`. A plugin on it, `Authentication`, runs before the action: without a valid admin session it shows the login form instead, except for a few open actions such as forgot-password.',
        'Before dispatch, `BackendValidator` checks the secret URL key (when "Add Secret Key to URLs" is on). Then `AbstractAction::dispatch()` checks the ACL permission.',
      ],
      scene: { active: ['router', 'auth', 'controller'], packet: 'auth' },
      learn: 1,
    },
    {
      title: 'ADMIN_RESOURCE',
      kind: 'Code',
      body: [
        "Each admin controller names the ACL resource it needs in the `ADMIN_RESOURCE` constant. `_isAllowed()` asks the authorization service whether the current user's role has that resource; if not, it answers 403 and renders the access-denied page.",
        'Forgetting to set it means inheriting `Magento_Backend::admin`, which every admin role has: a common security bug in custom modules.',
      ],
      scene: { active: ['controller', 'acl'], packet: 'acl', packetLabel: 'Magento_Cms::page' },
      code: {
        file: 'Magento\\Backend\\App\\AbstractAction (excerpt) and Cms Page\\Index',
        lang: 'php',
        snippet: `protected function _isAllowed()
{
    return $this->_authorization->isAllowed(static::ADMIN_RESOURCE);
}

// Magento\\Cms\\Controller\\Adminhtml\\Page\\Index
const ADMIN_RESOURCE = 'Magento_Cms::page';`,
        focus: [3, 7],
      },
      learn: 2,
    },
    {
      title: 'acl.xml',
      kind: 'Code',
      body: [
        "`acl.xml` declares resources as a tree under `Magento_Backend::admin`. System > Permissions > User Roles shows that tree as checkboxes; a role's choices are stored in `authorization_role` and `authorization_rule`.",
        'Finer resources sit below coarse ones: a role can see pages (`Magento_Cms::page`) without being allowed to save them (`Magento_Cms::save`).',
      ],
      scene: { active: ['acl'] },
      code: {
        file: 'Magento/Cms/etc/acl.xml (excerpt)',
        lang: 'xml',
        snippet: `<resource id="Magento_Backend::admin">
    <resource id="Magento_Backend::content">
        <resource id="Magento_Backend::content_elements">
            <resource id="Magento_Cms::page" title="Pages" sortOrder="10">
                <resource id="Magento_Cms::save" title="Save Page" sortOrder="10"/>
                <resource id="Magento_Cms::page_delete" title="Delete Page" sortOrder="20"/>`,
        focus: [4, 5],
      },
    },
    {
      title: 'Menus use the same resources',
      kind: 'Code',
      body: [
        "`menu.xml` adds menu items with a parent, an action path and a `resource`. Items whose resource the user lacks are simply not shown.",
        "Hiding a menu item is not security, though: the controller's `ADMIN_RESOURCE` check is what actually blocks the page.",
      ],
      scene: { active: ['menu', 'acl'] },
      code: {
        file: 'Magento/Cms/etc/adminhtml/menu.xml (excerpt)',
        lang: 'xml',
        snippet: `<add id="Magento_Cms::cms_page" title="Pages" module="Magento_Cms" sortOrder="0"
     parent="Magento_Backend::content_elements" action="cms/page"
     resource="Magento_Cms::page"/>`,
        focus: [3],
      },
      learn: 3,
    },
    {
      title: 'The grid is a UI component',
      kind: 'Code',
      body: [
        "The controller just renders the layout handle `cms_page_index`, which places the `cms_page_listing` UI component. Its XML declares the data source (with its own `aclResource`), the toolbar with filters and mass actions, and the columns.",
        'The grid then loads its rows over AJAX through the data provider, as the UI Components lesson showed. Forms such as `cms_page_form` work the same way.',
      ],
      scene: { active: ['controller', 'layout', 'listing', 'acl'], packet: 'listing' },
      code: {
        file: 'cms_page_index.xml and cms_page_listing.xml (excerpts)',
        lang: 'xml',
        snippet: `<referenceContainer name="content">
    <uiComponent name="cms_page_listing"/>
</referenceContainer>

<dataSource name="cms_page_listing_data_source" component="Magento_Ui/js/grid/provider">
    <aclResource>Magento_Cms::page</aclResource>`,
        focus: [2, 6],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        'An admin request goes **admin router** → **authentication plugin** → **secret key and `ADMIN_RESOURCE` check** against the role\'s rules from **acl.xml**. **menu.xml** and UI components hide what the role cannot use, and the page itself is usually a **UI listing or form**.',
        'That completes the platform services. Next: commerce flows, from quote to order.',
      ],
      scene: { active: ['request', 'router', 'auth', 'controller', 'acl', 'menu', 'layout', 'listing'] },
    },
  ],
};
