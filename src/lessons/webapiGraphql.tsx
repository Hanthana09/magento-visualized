// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Webapi/etc/di.xml, GraphQl/etc/di.xml (front names rest, graphql)
//   app/code/Magento/Webapi/etc/webapi_rest/di.xml (FrontControllerInterface → Webapi\Controller\Rest;
//     user contexts token 10, oauth 40, guest 100; request processors; guestAuthorization plugin)
//   app/code/Magento/Customer/etc/webapi_rest/di.xml (customerSessionUserContext 20, customerAuthorization plugin)
//   app/code/Magento/GraphQl/etc/graphql/di.xml (FrontControllerInterface → GraphQl\Controller\GraphQl)
//   app/code/Magento/PageCache/etc/frontend/di.xml (BuiltinPlugin on FrontControllerInterface, frontend only)
//   app/code/Magento/Webapi/Controller/Rest.php::dispatch (validate, RequestProcessorPool::getProcessor, process)
//   app/code/Magento/Webapi/Controller/Rest/SynchronousRequestProcessor.php::process
//   app/code/Magento/Webapi/Controller/Rest/InputParamsResolver.php::resolve, getInputData (merges URL params)
//   app/code/Magento/Webapi/Controller/Rest/RequestValidator.php::validate, checkPermissions
//   app/code/Magento/Webapi/Model/Plugin/GuestAuthorization.php ("anonymous"),
//     app/code/Magento/Customer/Model/Customer/Authorization.php ("self"),
//     app/code/Magento/Integration/Api/AuthorizationServiceInterface.php (PERMISSION_ANONYMOUS, PERMISSION_SELF)
//   app/code/Magento/Webapi/Model/WebapiRoleLocator.php::getAclRoleId (ACL role by user id + type; none for customers)
//   app/code/Magento/Catalog/etc/webapi.xml (GET /V1/products/:sku)
//   app/code/Magento/GraphQl/Controller/GraphQl.php::dispatch (parse, schemaGenerator->generate, queryProcessor->process)
//   lib/internal/Magento/Framework/GraphQl/Query/QueryProcessor.php (GraphQL\GraphQL::executeQuery, webonyx)
//   lib/internal/Magento/Framework/GraphQl/Query/ResolverInterface.php::resolve
//   lib/internal/Magento/Framework/GraphQlSchemaStitching/GraphQlReader.php (reads schema.graphqls via file resolver)
//   app/code/Magento/CatalogGraphQl/etc/schema.graphqls (Query.products @resolver),
//     CatalogGraphQl/Model/Resolver/Products.php (uses ProductQueryInterface)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'How REST and GraphQL requests flow through Magento',
  text: {
    client: { label: 'API client', sub: 'REST or GraphQL' },
    index: { label: 'pub/index.php', sub: 'same entry point' },
    http: { label: 'App\\Http', sub: 'launch() · picks the area' },
    restfc: { label: 'Webapi\\Controller\\Rest', sub: 'area webapi_rest' },
    restroute: { label: 'webapi.xml route', sub: 'Rest\\Router::match()' },
    validator: { label: 'Auth + ACL', sub: 'Rest\\RequestValidator' },
    gqlfc: { label: 'Controller\\GraphQl', sub: 'area graphql' },
    schema: { label: 'schema.graphqls', sub: 'merged from all modules' },
    resolver: { label: 'Resolver', sub: 'ResolverInterface' },
    service: { label: 'Service layer', sub: 'repositories · services' },
  },
  edges: [
    ['client', 'index'],
    ['index', 'http'],
    ['http', 'restfc'],
    ['http', 'gqlfc'],
    ['restfc', 'restroute'],
    ['restroute', 'validator'],
    ['validator', 'service'],
    ['gqlfc', 'schema'],
    ['schema', 'resolver'],
    ['resolver', 'service'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    groups: {
      rest: { x: 240, y: 50, w: 750, h: 120, label: 'REST' },
      gql: { x: 240, y: 270, w: 750, h: 120, label: 'GraphQL' },
    },
    nodes: {
      client: { x: 110, y: 60, w: 180 },
      index: { x: 110, y: 170, w: 180 },
      http: { x: 110, y: 280, w: 180 },
      restfc: { x: 380, y: 120, w: 220 },
      restroute: { x: 620, y: 120, w: 190 },
      validator: { x: 860, y: 120, w: 190 },
      gqlfc: { x: 380, y: 340, w: 220 },
      schema: { x: 620, y: 340, w: 190 },
      resolver: { x: 860, y: 340, w: 190 },
      service: { x: 860, y: 230, w: 190, h: 50 },
    },
  },
  narrow: {
    viewBox: '0 0 400 480',
    nodes: {
      client: { x: 105, y: 36, w: 186, h: 48 },
      index: { x: 295, y: 36, w: 186, h: 48 },
      http: { x: 200, y: 112, w: 230, h: 48 },
      restfc: { x: 104, y: 200, w: 192, h: 50 },
      restroute: { x: 104, y: 280, w: 192, h: 50 },
      validator: { x: 104, y: 360, w: 192, h: 50 },
      gqlfc: { x: 298, y: 200, w: 188, h: 50 },
      schema: { x: 298, y: 280, w: 188, h: 50 },
      resolver: { x: 298, y: 360, w: 188, h: 50 },
      service: { x: 200, y: 445, w: 230, h: 48 },
    },
  },
});

export const webapiGraphql: Lesson<FlowState> = {
  id: 'webapi-graphql',
  title: 'REST & GraphQL Requests',
  summary:
    'What changes when a request is an API call: an area-specific front controller, webapi.xml routes and ACL for REST, and schemas and resolvers for GraphQL.',
  minutes: 8,
  learn: [
    'How the API areas swap in their own front controllers',
    'How webapi.xml maps a URL to a service contract method',
    'Where REST authenticates the caller and checks ACL',
    'How GraphQL schemas and resolvers are wired',
    'Why REST endpoints need no controller classes',
  ],
  ...flow,
  steps: [
    {
      title: 'Same door, different area',
      kind: 'Flow',
      body: [
        'API calls enter through `pub/index.php` like any page. `Http::launch()` sees the front name `rest` or `graphql` and switches to the area `webapi_rest` or `graphql`.',
        'From there neither uses the storefront\'s router list: each area brings its own front controller.',
      ],
      scene: { active: ['client', 'index', 'http'], packet: 'http', packetLabel: '/rest/V1/products/:sku' },
    },
    {
      title: 'A different front controller',
      kind: 'Code',
      body: [
        'Each API module sets a preference for `FrontControllerInterface` in its area\'s `di.xml`: `Magento\\Webapi\\Controller\\Rest` for `webapi_rest`, `Magento\\GraphQl\\Controller\\GraphQl` for `graphql`.',
        'Plugins are area-specific too. The built-in full page cache plugin is declared in `Magento_PageCache`\'s `etc/frontend/di.xml`, so it never wraps an API call.',
      ],
      scene: { active: ['http', 'restfc', 'gqlfc'] },
      code: {
        file: 'webapi_rest/di.xml and graphql/di.xml (excerpts, reformatted)',
        lang: 'xml',
        snippet: `<!-- Magento/Webapi/etc/webapi_rest/di.xml -->
<preference for="Magento\\Framework\\App\\FrontControllerInterface"
            type="Magento\\Webapi\\Controller\\Rest" />
<!-- Magento/GraphQl/etc/graphql/di.xml -->
<preference for="Magento\\Framework\\App\\FrontControllerInterface"
            type="Magento\\GraphQl\\Controller\\GraphQl" />`,
        focus: [3, 6],
      },
      learn: 0,
    },
    {
      title: 'REST: match a route',
      kind: 'Code',
      body: [
        '`Rest::dispatch()` validates the request and passes it to a processor; ordinary calls go to `SynchronousRequestProcessor`. Its router matches the HTTP method and path against the routes from every module\'s `etc/webapi.xml`.',
        'A route names a **service contract** method and the ACL resources it needs. URL placeholders such as `:sku` become method arguments.',
      ],
      scene: { active: ['restfc', 'restroute'], packet: 'restroute', groups: ['rest'] },
      code: {
        file: 'Magento/Catalog/etc/webapi.xml (excerpt)',
        lang: 'xml',
        snippet: `<route url="/V1/products/:sku" method="GET">
    <service class="Magento\\Catalog\\Api\\ProductRepositoryInterface" method="get"/>
    <resources>
        <resource ref="Magento_Catalog::products" />
    </resources>
</route>`,
        focus: [1, 2, 4],
      },
      learn: 1,
    },
    {
      title: 'REST: who is calling',
      kind: 'Code',
      body: [
        'The caller is resolved by user contexts in sort order: bearer token (10), customer session (20), OAuth signature (40), and guest (100) if nothing else matched. `RequestValidator` then checks every ACL resource on the route.',
        'Resource `anonymous` is open to anyone; `self` lets a customer reach their own data. Everything else needs an admin or integration with that ACL resource.',
      ],
      scene: { active: ['restroute', 'validator'], packet: 'validator', groups: ['rest'] },
      code: {
        file: 'Rest\\RequestValidator (excerpt)',
        lang: 'php',
        snippet: `public function validate()
{
    $route = $this->router->match($this->request);
    $this->checkPermissions($route);
    $this->onlyHttps($route);
    $this->checkBackpressure($route);
}`,
        focus: [3, 4],
      },
      learn: 2,
    },
    {
      title: 'REST: call the service',
      kind: 'Code',
      body: [
        'The JSON body and URL parameters are converted into the method\'s typed arguments, the service runs, and its return value is turned back into arrays and serialized.',
        'There is no controller class per endpoint: the `Api/` interface **is** the endpoint. Any service contract can be exposed with a few lines of `webapi.xml`.',
      ],
      scene: { active: ['validator', 'service'], packet: 'service', groups: ['rest'] },
      code: {
        file: 'SynchronousRequestProcessor::process() (simplified)',
        lang: 'php',
        snippet: `$inputParams = $this->inputParamsResolver->resolve();
$route = $this->inputParamsResolver->getRoute();
$service = $this->objectManager->get($route->getServiceClass());
$outputData = call_user_func_array([$service, $route->getServiceMethod()], $inputParams);
$outputData = $this->serviceOutputProcessor->process($outputData, /* ... */);
$this->response->prepareResponse($outputData);`,
        focus: [3, 4],
      },
      learn: 4,
    },
    {
      title: 'GraphQL: one endpoint, one schema',
      kind: 'Code',
      body: [
        'Every GraphQL call goes to `/graphql`. `Controller\\GraphQl` parses the query, generates the schema from the `schema.graphqls` files of all modules and executes it with the webonyx `graphql-php` library.',
        'The `@resolver` directive in the schema names the class that answers a field.',
      ],
      scene: { active: ['http', 'gqlfc', 'schema'], packet: 'schema', packetLabel: 'query { products }', groups: ['gql'] },
      code: {
        file: 'Magento/CatalogGraphQl/etc/schema.graphqls (simplified)',
        lang: 'js',
        snippet: `type Query {
    products (
        search: String
        filter: ProductAttributeFilterInput
        pageSize: Int = 20
        currentPage: Int = 1
    ): Products
    @resolver(class: "Magento\\\\CatalogGraphQl\\\\Model\\\\Resolver\\\\Products")
}`,
        focus: [2, 8],
      },
      learn: 3,
    },
    {
      title: 'GraphQL: resolvers',
      kind: 'Code',
      body: [
        'A resolver implements `ResolverInterface::resolve()` and receives the field, the request context, resolve info, the parent value and the arguments.',
        'Resolvers belong to the presentation layer. `Products` hands its arguments to a `ProductQueryInterface` search; others call repositories or services. Business rules stay below.',
      ],
      scene: { active: ['schema', 'resolver', 'service'], packet: 'resolver', groups: ['gql'] },
      code: {
        file: 'Magento\\Framework\\GraphQl\\Query\\ResolverInterface (excerpt)',
        lang: 'php',
        snippet: `public function resolve(
    Field $field,
    $context,
    ResolveInfo $info,
    array $value = null,
    array $args = null
);`,
        focus: [1, 6],
      },
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**REST:** `rest` → `Webapi\\Controller\\Rest` → `webapi.xml` route → user context + ACL → service contract. **GraphQL:** `graphql` → `Controller\\GraphQl` → schema → resolvers.',
        'Both land in the same service and domain layers as the storefront. Chapter 3 opens the box they all depend on: the ObjectManager and `di.xml`.',
      ],
      scene: {
        active: ['client', 'index', 'http', 'restfc', 'restroute', 'validator', 'gqlfc', 'schema', 'resolver', 'service'],
        groups: ['rest', 'gql'],
      },
    },
  ],
};
