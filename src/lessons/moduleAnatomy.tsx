// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/registration.php, etc/module.xml, composer.json (name, autoload.files)
//   app/code/Magento/Customer/ directory listing and etc/, etc/frontend/, etc/adminhtml/ listings
//   app/code/Magento/{Directory,Eav}/etc/module.xml (sequence)
//   lib/internal/Magento/Framework/Component/ComponentRegistrar.php (MODULE, LIBRARY, THEME, LANGUAGE, SETUP)
//   app/etc/NonComposerComponentRegistration.php, app/etc/registration_globlist.php, root composer.json autoload.files
//   lib/internal/Magento/Framework/Module/ModuleList/Loader.php::load, expandSequence (reads <path>/etc/module.xml, sorts, throws on circular sequence)
//   lib/internal/Magento/Framework/Module/ModuleList.php::getNames (enabled modules from config.php, in order)
//   lib/internal/Magento/Framework/Module/Dir/Reader.php::getFiles (iterates getNames() when collecting XML)
//   setup/src/Magento/Setup/Model/Installer.php::createModulesConfig (new modules => 1, writes app/etc/config.php)
//   setup/src/Magento/Setup/Console/Command/ModuleDisableCommand.php (exists)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const tree = ['registration', 'modulexml', 'etcfiles', 'areadirs', 'apidir', 'modeldir', 'controllerdir', 'viewdir'];

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Anatomy of a Magento module and how Magento registers it',
  text: {
    registration: { label: 'registration.php', sub: 'registers name + path' },
    modulexml: { label: 'etc/module.xml', sub: 'name + <sequence>' },
    etcfiles: { label: 'etc/*.xml', sub: 'di · events · webapi · acl' },
    areadirs: { label: 'etc/frontend/ …', sub: 'per-area config' },
    apidir: { label: 'Api/', sub: 'service contracts' },
    modeldir: { label: 'Model/', sub: 'domain + ResourceModel/' },
    controllerdir: { label: 'Controller/', sub: 'actions' },
    viewdir: { label: 'view/<area>/', sub: 'layout · templates · web' },
    glob: { label: 'app/code modules', sub: 'globbed at autoload' },
    composer: { label: 'vendor modules', sub: 'composer autoload files' },
    registrar: { label: 'ComponentRegistrar', sub: 'module name → path' },
    loader: { label: 'ModuleList\\Loader', sub: 'reads module.xml · sorts' },
    config: { label: 'app/etc/config.php', sub: "'Magento_Customer' => 1" },
  },
  edges: [
    ['glob', 'registrar'],
    ['composer', 'registrar'],
    ['registrar', 'loader'],
    ['modulexml', 'loader'],
    ['loader', 'config'],
  ],
  wide: {
    viewBox: '0 0 1000 460',
    groups: { module: { x: 14, y: 14, w: 446, h: 432, label: 'Magento_Customer/' } },
    nodes: {
      registration: { x: 130, y: 85, w: 196 },
      modulexml: { x: 344, y: 85, w: 196 },
      etcfiles: { x: 130, y: 180, w: 196 },
      areadirs: { x: 344, y: 180, w: 196 },
      apidir: { x: 130, y: 275, w: 196 },
      modeldir: { x: 344, y: 275, w: 196 },
      controllerdir: { x: 130, y: 370, w: 196 },
      viewdir: { x: 344, y: 370, w: 196 },
      glob: { x: 625, y: 70, w: 200 },
      composer: { x: 865, y: 70, w: 200 },
      registrar: { x: 745, y: 175, w: 220 },
      loader: { x: 745, y: 280, w: 220 },
      config: { x: 745, y: 385, w: 220 },
    },
  },
  narrow: {
    viewBox: '0 0 400 610',
    groups: { module: { x: 6, y: 8, w: 388, h: 282, label: 'Magento_Customer/' } },
    hideEdges: ['modulexml>loader'],
    nodes: {
      registration: { x: 102, y: 62, w: 180, h: 48 },
      modulexml: { x: 298, y: 62, w: 180, h: 48 },
      etcfiles: { x: 102, y: 124, w: 180, h: 48 },
      areadirs: { x: 298, y: 124, w: 180, h: 48 },
      apidir: { x: 102, y: 186, w: 180, h: 48 },
      modeldir: { x: 298, y: 186, w: 180, h: 48 },
      controllerdir: { x: 102, y: 248, w: 180, h: 48 },
      viewdir: { x: 298, y: 248, w: 180, h: 48 },
      glob: { x: 102, y: 335, w: 186, h: 50 },
      composer: { x: 298, y: 335, w: 186, h: 50 },
      registrar: { x: 200, y: 415, w: 240, h: 50 },
      loader: { x: 200, y: 495, w: 240, h: 50 },
      config: { x: 200, y: 575, w: 240, h: 50 },
    },
  },
});

export const moduleAnatomy: Lesson<FlowState> = {
  id: 'module-anatomy',
  title: 'Anatomy of a Module',
  summary:
    'What a module is on disk, the two files that make it exist, and how Magento finds, orders and enables it.',
  minutes: 7,
  learn: [
    'The two files that make a folder a module',
    'How app/code and vendor modules get registered',
    'What <sequence> in module.xml controls',
    'Where config and code go inside a module',
    'How app/etc/config.php enables modules',
  ],
  ...flow,
  steps: [
    {
      title: 'A module is a folder',
      kind: 'Concept',
      body: [
        'A module is a directory named after a vendor and a module, such as `Magento_Customer`. In a Composer install it lives in `vendor/magento/module-customer`; project code usually sits in `app/code/<Vendor>/<Module>`.',
        'Two files make it a module: `registration.php` and `etc/module.xml`. Everything else is optional and found by convention.',
      ],
      scene: { active: tree, groups: ['module'] },
    },
    {
      title: 'registration.php',
      kind: 'Code',
      body: [
        '`registration.php` tells `ComponentRegistrar` the module\'s name and path. Themes, language packs and libraries register the same way with a different type.',
        'Magento does not scan the disk for modules: if this file never runs, the module does not exist.',
      ],
      scene: { active: ['registration', 'registrar'], groups: ['module'] },
      code: {
        file: 'Magento/Customer/registration.php (excerpt)',
        lang: 'php',
        snippet: `use Magento\\Framework\\Component\\ComponentRegistrar;

ComponentRegistrar::register(ComponentRegistrar::MODULE, 'Magento_Customer', __DIR__);`,
        focus: [3],
      },
    },
    {
      title: 'etc/module.xml',
      kind: 'Code',
      body: [
        '`etc/module.xml` declares the module name and, optionally, a `<sequence>`: modules that must be loaded before this one.',
        '`Magento_Customer` builds on customer attributes (EAV) and countries and regions (Directory), so it lists both.',
      ],
      scene: { active: ['modulexml'], groups: ['module'] },
      code: {
        file: 'Magento/Customer/etc/module.xml (excerpt)',
        lang: 'xml',
        snippet: `<module name="Magento_Customer">
    <sequence>
        <module name="Magento_Eav"/>
        <module name="Magento_Directory"/>
    </sequence>
</module>`,
        focus: [1, 2, 3, 4, 5],
      },
      learn: 0,
    },
    {
      title: 'app/code or vendor',
      kind: 'Code',
      body: [
        'Composer packages list `registration.php` under `autoload.files`, so Composer\'s autoloader runs it. Modules in `app/code` have no package: the root `composer.json` autoloads `app/etc/NonComposerComponentRegistration.php`, which globs `app/code/*/*/registration.php`.',
        'Both routes end in `ComponentRegistrar`. Use `app/code` for project-only code and a Composer package for code shared between projects.',
      ],
      scene: { active: ['glob', 'composer', 'registrar'] },
      code: {
        file: 'Magento/Customer/composer.json (excerpt)',
        lang: 'js',
        snippet: `"autoload": {
    "files": [
        "registration.php"
    ],
    "psr-4": {
        "Magento\\\\Customer\\\\": ""
    }
}`,
        focus: [2, 3],
      },
      learn: 1,
    },
    {
      title: 'Load order',
      kind: 'Flow',
      body: [
        '`ModuleList\\Loader` asks `ComponentRegistrar` for every module path, reads each `etc/module.xml` and sorts the list so every module comes after the modules in its `<sequence>`.',
        'That order is used whenever Magento collects a file type from all modules (every `di.xml`, every `events.xml`), so a module merged later can override one merged earlier.',
      ],
      stat: { value: 'Order', label: 'is all <sequence> sets; a circular sequence makes the loader throw a LogicException' },
      scene: { active: ['registrar', 'modulexml', 'loader'] },
      learn: 2,
    },
    {
      title: 'app/etc/config.php',
      kind: 'Code',
      body: [
        '`bin/magento setup:upgrade` writes the sorted list to `app/etc/config.php`. New modules are added as enabled (`1`); `module:disable` sets one to `0`.',
        'At runtime `ModuleList` reads this file: only modules set to `1` are loaded, in the order listed.',
      ],
      scene: { active: ['loader', 'config'] },
      code: {
        file: 'app/etc/config.php (simplified)',
        lang: 'php',
        snippet: `return [
    'modules' => [
        'Magento_Store' => 1,
        'Magento_Directory' => 1,
        'Magento_Eav' => 1,
        'Magento_Customer' => 1,
        'Vendor_Unused' => 0,
    ],
];`,
        focus: [6, 7],
      },
      learn: 4,
    },
    {
      title: 'What goes where',
      kind: 'Concept',
      body: [
        'Global config lives in `etc/`: `di.xml`, `events.xml`, `webapi.xml`, `acl.xml`, `config.xml`, `db_schema.xml`, `crontab.xml`. Area-only files go in `etc/frontend/`, `etc/adminhtml/`, `etc/webapi_rest/` or `etc/graphql/`; `routes.xml` only exists per area.',
        'Code folders follow the layers: `Api/` for contracts, `Model/` for domain and `ResourceModel/`, `Controller/` for actions, `view/<area>/` for layout, templates and JS. Classes autoload by PSR-4 from the module root.',
      ],
      scene: { active: tree.slice(2), groups: ['module'] },
      learn: 3,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**registration.php → ComponentRegistrar → module.xml `<sequence>` → app/etc/config.php.** Two files make a module; Composer or the `app/code` glob registers it; config.php enables and orders it.',
        'Next: the `bin/magento` commands that act on this list and build what a module needs at runtime.',
      ],
      scene: { active: [...tree, 'glob', 'composer', 'registrar', 'loader', 'config'], groups: ['module'] },
    },
  ],
};
