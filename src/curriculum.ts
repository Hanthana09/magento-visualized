import type { CurriculumChapter } from './types';

/**
 * The full planned course. Only lessons that exist in src/lessons/index.ts
 * are playable; the rest show as "soon" in the sidebar.
 */
export const curriculum: CurriculumChapter[] = [
  {
    id: 'foundations',
    title: '01. Foundations',
    lessons: [
      { id: 'layered-architecture', title: 'The Layered Architecture' },
      { id: 'module-anatomy', title: 'Anatomy of a Module' },
      { id: 'cli-lifecycle', title: 'bin/magento & Deploy Lifecycle' },
    ],
  },
  {
    id: 'request',
    title: '02. Request Lifecycle',
    lessons: [
      { id: 'request-lifecycle', title: 'From index.php to Response' },
      { id: 'areas', title: 'Areas & Routing' },
      { id: 'webapi-graphql', title: 'REST & GraphQL Requests' },
    ],
  },
  {
    id: 'di',
    title: '03. Dependency Injection',
    lessons: [
      { id: 'object-manager', title: 'ObjectManager & di.xml' },
      { id: 'preferences-virtual-types', title: 'Preferences & Virtual Types' },
      { id: 'factories-proxies', title: 'Factories, Proxies & Generated Code' },
    ],
  },
  {
    id: 'extensibility',
    title: '04. Extending Magento',
    lessons: [
      { id: 'plugins', title: 'Plugins (Interceptors)' },
      { id: 'events-observers', title: 'Events & Observers' },
      { id: 'plugin-vs-observer', title: 'Plugin vs Observer vs Preference' },
    ],
  },
  {
    id: 'data',
    title: '05. Data Layer',
    lessons: [
      { id: 'service-contracts', title: 'Service Contracts & Repositories' },
      { id: 'resource-models', title: 'Models, Resource Models & Collections' },
      { id: 'declarative-schema', title: 'Declarative Schema & Patches' },
      { id: 'eav', title: 'EAV Explained' },
    ],
  },
  {
    id: 'frontend',
    title: '06. Frontend',
    lessons: [
      { id: 'layout-xml', title: 'Layout XML, Blocks & Templates' },
      { id: 'ui-components', title: 'UI Components & Knockout' },
      { id: 'requirejs', title: 'RequireJS & Static Content' },
      { id: 'themes-hyva', title: 'Theme Fallback & Hyvä' },
    ],
  },
  {
    id: 'platform',
    title: '07. Platform Services',
    lessons: [
      { id: 'scopes', title: 'Websites, Stores & Config Scopes' },
      { id: 'indexers', title: 'Indexers & Mview' },
      { id: 'caching', title: 'Cache Types, FPC & Varnish' },
      { id: 'queues-cron', title: 'Message Queues & Cron' },
      { id: 'acl-admin', title: 'Admin, ACL & UI Listings' },
    ],
  },
  {
    id: 'commerce',
    title: '08. Commerce Flows',
    lessons: [
      { id: 'quote-to-order', title: 'Quote → Order → Invoice → Shipment' },
      { id: 'totals-collectors', title: 'Totals Collectors' },
      { id: 'payment-shipping', title: 'Payment & Shipping Pipelines' },
    ],
  },
  {
    id: 'together',
    title: '09. Putting It All Together',
    lessons: [
      { id: 'life-of-add-to-cart', title: 'Life of an Add-to-Cart' },
      { id: 'life-of-product-page', title: 'Life of a Product Page' },
    ],
  },
];
