// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   bin/magento (CLI check, app/bootstrap.php, ErrorHandler, new Console\Cli('Magento CLI'))
//   lib/internal/Magento/Framework/Console/Cli.php::getApplicationCommands (setup CommandList,
//     CommandListInterface only when DeploymentConfig::isAvailable(), vendor CommandLocator lists)
//   app/code/Magento/Deploy/etc/di.xml (CommandListInterface "commands" argument, setModeCommand)
//   setup/src/Magento/Setup/Console/Command/UpgradeCommand.php::execute (setup:upgrade, --keep-generated,
//     production "Please re-run Magento compile command" message)
//   setup/src/Magento/Setup/Model/Installer.php::updateModulesSequence, installSchema, installDataFixtures,
//     handleDBSchemaData (applySchemaPatch / applyDataPatch), cleanupGeneratedFiles
//   setup/src/Magento/Setup/Console/Command/DiCompileCommand.php (NAME, operations) and
//     setup/src/Magento/Setup/Module/Di/App/Task/OperationFactory.php (proxy, repository, extension attributes,
//     application code, interception, area config generators)
//   lib/internal/Magento/Framework/App/ObjectManager/ConfigWriter/Filesystem.php (generated/metadata/<area>.php)
//   lib/internal/Magento/Framework/App/EnvironmentFactory.php::getMode (compiled if generated/metadata/global.php exists)
//   lib/internal/Magento/Framework/ObjectManager/DefinitionFactory.php::createClassDefinition (registers
//     Code\Generator\Autoloader, which generates missing classes on first use)
//   setup/src/Magento/Setup/Console/Command/DeployStaticContentCommand.php::checkAppMode (-f outside production)
//   lib/internal/Magento/Framework/App/Filesystem/DirectoryList.php (pub/static, generated/code, generated/metadata)
//   nginx.conf.sample (/static/ misses rewritten to /static.php)
//   lib/internal/Magento/Framework/App/StaticResource.php::launch (404 in production unless SCD on demand is set)
//   app/code/Magento/Deploy/Model/Mode.php::enableProductionMode, Deploy/Model/Filesystem.php::regenerateStatic
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'bin/magento and the deploy commands with what each one writes',
  text: {
    bin: { label: 'bin/magento', sub: 'PHP CLI entry point' },
    cli: { label: 'Console\\Cli', sub: 'Symfony Console app' },
    cmdlist: { label: 'Command lists', sub: 'setup · di.xml · vendor' },
    upgrade: { label: 'setup:upgrade', sub: 'modules · schema · patches' },
    compile: { label: 'setup:di:compile', sub: 'generated code + DI config' },
    static: { label: 'setup:static-content:deploy', sub: 'themes × locales' },
    mode: { label: 'Deploy mode', sub: 'developer · default · production' },
    configphp: { label: 'app/etc/config.php', sub: 'module list' },
    db: { label: 'Database', sub: 'db_schema.xml + patches' },
    generated: { label: 'generated/', sub: 'code/ + metadata/' },
    pubstatic: { label: 'pub/static/', sub: 'CSS · JS · images' },
  },
  edges: [
    ['bin', 'cli'],
    ['cli', 'cmdlist'],
    ['cmdlist', 'upgrade'],
    ['upgrade', 'compile'],
    ['compile', 'static'],
    ['upgrade', 'configphp'],
    ['upgrade', 'db'],
    ['compile', 'generated'],
    ['static', 'pubstatic'],
    ['mode', 'compile'],
    ['mode', 'static'],
  ],
  wide: {
    viewBox: '0 0 1000 450',
    nodes: {
      bin: { x: 110, y: 60, w: 170 },
      cli: { x: 340, y: 60, w: 180 },
      cmdlist: { x: 590, y: 60, w: 210 },
      upgrade: { x: 340, y: 180, w: 250 },
      compile: { x: 340, y: 290, w: 250 },
      static: { x: 340, y: 400, w: 260 },
      mode: { x: 110, y: 345, w: 190 },
      configphp: { x: 780, y: 155, w: 220, h: 50 },
      db: { x: 780, y: 215, w: 220, h: 50 },
      generated: { x: 780, y: 290, w: 220, h: 50 },
      pubstatic: { x: 780, y: 400, w: 220, h: 50 },
    },
  },
  narrow: {
    viewBox: '0 0 400 570',
    hideEdges: ['mode>compile'],
    nodes: {
      bin: { x: 105, y: 40, w: 180, h: 48 },
      cli: { x: 295, y: 40, w: 180, h: 48 },
      cmdlist: { x: 295, y: 112, w: 180, h: 48 },
      upgrade: { x: 108, y: 205, w: 196, h: 50 },
      compile: { x: 108, y: 320, w: 196, h: 50 },
      static: { x: 108, y: 440, w: 196, h: 50 },
      mode: { x: 200, y: 530, w: 240, h: 48 },
      configphp: { x: 312, y: 185, w: 160, h: 46 },
      db: { x: 312, y: 240, w: 160, h: 46 },
      generated: { x: 312, y: 320, w: 160, h: 46 },
      pubstatic: { x: 312, y: 440, w: 160, h: 46 },
    },
  },
});

export const cliLifecycle: Lesson<FlowState> = {
  id: 'cli-lifecycle',
  title: 'bin/magento & Deploy Lifecycle',
  summary:
    'How bin/magento boots and finds its commands, and what setup:upgrade, setup:di:compile and static content deploy each write.',
  minutes: 8,
  learn: [
    'How bin/magento boots and where its commands come from',
    'What setup:upgrade changes',
    'What setup:di:compile writes to generated/',
    'When static content has to be deployed',
    'How deploy modes change the routine',
  ],
  ...flow,
  steps: [
    {
      title: 'One CLI, three build steps',
      kind: 'Concept',
      body: [
        '`bin/magento` is how you change a Magento install: enable modules, update the database, build generated code and publish static files.',
        'Three commands cover most deploys: `setup:upgrade`, `setup:di:compile` and `setup:static-content:deploy`. Each writes to a different place.',
      ],
      scene: { active: ['bin', 'upgrade', 'compile', 'static'] },
    },
    {
      title: 'Booting the CLI',
      kind: 'Code',
      body: [
        '`bin/magento` refuses to run outside the CLI, loads the same `app/bootstrap.php` as `pub/index.php`, sets an error handler and runs `Magento\\Framework\\Console\\Cli`.',
        '`Cli` extends Symfony Console\'s `Application`, so commands, options and `--help` behave as in any Symfony tool.',
      ],
      scene: { active: ['bin', 'cli'] },
      code: {
        file: 'bin/magento (simplified)',
        lang: 'php',
        snippet: `if (PHP_SAPI !== 'cli') {
    echo 'bin/magento must be run as a CLI application';
    exit(1);
}
require __DIR__ . '/../app/bootstrap.php';
$application = new Magento\\Framework\\Console\\Cli('Magento CLI');
$application->run();`,
        focus: [5, 6, 7],
      },
    },
    {
      title: 'Where commands come from',
      kind: 'Code',
      body: [
        '`Cli` merges three lists: the setup commands, the `commands` argument of `CommandListInterface` from every module\'s `di.xml` (only once Magento is installed), and lists registered by vendor packages.',
        'So adding a command to your module is one `<item>` in `di.xml`, like this one from `Magento_Deploy`.',
      ],
      scene: { active: ['cli', 'cmdlist'] },
      code: {
        file: 'Magento/Deploy/etc/di.xml (excerpt)',
        lang: 'xml',
        snippet: `<type name="Magento\\Framework\\Console\\CommandListInterface">
    <arguments>
        <argument name="commands" xsi:type="array">
            <item name="setModeCommand" xsi:type="object">Magento\\Deploy\\Console\\Command\\SetModeCommand</item>
        </argument>
    </arguments>
</type>`,
        focus: [1, 4],
      },
      learn: 0,
    },
    {
      title: 'setup:upgrade',
      kind: 'Code',
      body: [
        'Run it after adding or updating modules. It rewrites the module list in `app/etc/config.php`, cleans caches and, unless you pass `--keep-generated`, deletes generated code.',
        'Then it applies declarative schema (`db_schema.xml`) and schema patches, then data patches, and finally runs `app:config:import`.',
      ],
      scene: { active: ['cmdlist', 'upgrade', 'configphp', 'db'] },
      code: {
        file: 'UpgradeCommand::execute() (simplified)',
        lang: 'php',
        snippet: `$installer->updateModulesSequence($keepGenerated);
$this->cache->clean();
$installer->installSchema($request);
$installer->installDataFixtures($request, true);
// ...then runs app:config:import`,
        focus: [1, 3, 4],
      },
      learn: 1,
    },
    {
      title: 'setup:di:compile',
      kind: 'Flow',
      body: [
        'It scans every module and writes PHP into `generated/code/`: interceptors for plugins, factories, proxies, repositories and extension-attribute classes. It also writes compiled DI config per area to `generated/metadata/`.',
        'Without it, an autoloader generates a missing class on first use, in any mode. Once `generated/metadata/global.php` exists, Magento uses the compiled DI config instead of reading every `di.xml`.',
      ],
      scene: { active: ['upgrade', 'compile', 'generated'] },
      learn: 2,
    },
    {
      title: 'Static content',
      kind: 'Code',
      body: [
        'Theme files, LESS, JS and images are published to `pub/static/` for each theme and locale. `setup:static-content:deploy` does this ahead of time.',
        'The web server rewrites any `/static/` miss to `pub/static.php`. In developer and default mode that publishes the file on demand (and the command refuses to run without `-f`); in production it returns 404 unless on-demand deploy is enabled in `env.php`.',
      ],
      scene: { active: ['compile', 'static', 'pubstatic'] },
      code: {
        file: 'nginx.conf.sample (simplified)',
        lang: 'js',
        snippet: `location /static/ {
    if (!-f $request_filename) {
        rewrite ^/static/(version\\d*/)?(.*)$ /static.php?resource=$2 last;
    }
}`,
        focus: [2, 3],
      },
      learn: 3,
    },
    {
      title: 'Deploy modes',
      kind: 'Concept',
      body: [
        '`deploy:mode:set production` turns on maintenance mode, wipes caches, `generated/` and `pub/static/`, then runs the compile and static deploy for you (unless you pass `--skip-compilation`).',
        'In production, `setup:upgrade` without `--keep-generated` deletes generated code and tells you to re-run `setup:di:compile`. So a release runs the three commands in order: upgrade, compile, static deploy.',
      ],
      scene: { active: ['mode', 'upgrade', 'compile', 'static'] },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**upgrade → compile → static deploy.** `setup:upgrade` syncs modules and the database, `setup:di:compile` fills `generated/`, static deploy fills `pub/static/`. In developer mode the last two happen lazily.',
        'Next: follow one HTTP request from `pub/index.php` to the response.',
      ],
      scene: { active: ['bin', 'cli', 'cmdlist', 'upgrade', 'compile', 'static', 'configphp', 'db', 'generated', 'pubstatic'] },
    },
  ],
};
