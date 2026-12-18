// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Customer/etc/db_schema.xml (customer_group table), etc/db_schema_whitelist.json
//   lib/internal/Magento/Framework/Setup/Declaration/Schema/Dto/Factories/Table.php (engine defaults to innodb)
//   app/etc/di.xml (Schema\FileSystem\XmlReader: db_schema.xml merged by table name, column name, referenceId)
//   lib/internal/Magento/Framework/Setup/Declaration/Schema/Diff/Diff.php::canBeRegistered (destructive
//     operations only for elements in a module's db_schema_whitelist.json)
//   lib/internal/Magento/Framework/Setup/Declaration/Schema/etc/schema.xsd (column onCreate attribute),
//     Db/MySQL/DDL/Triggers/MigrateDataFrom.php (onCreate="migrateDataFrom(...)")
//   lib/internal/Magento/Framework/Setup/Declaration/Schema/DryRunLogger.php (--dry-run,
//     var/log/dry-run-installation.log)
//   app/code/Magento/Developer/Console/Command/TablesWhitelistGenerateCommand.php
//     (setup:db-declaration:generate-whitelist --module-name)
//   setup/src/Magento/Setup/Console/Command/UpgradeCommand.php (installSchema, then installDataFixtures)
//   setup/src/Magento/Setup/Model/Installer.php::installSchema (declarativeInstallSchema, then schema patches,
//     then recurring), installDataFixtures (data patches)
//   lib/internal/Magento/Framework/Setup/Patch/PatchInterface.php (apply, getAliases),
//     DependentPatchInterface.php (getDependencies), DataPatchInterface, SchemaPatchInterface,
//     PatchHistory.php (patch_list table), PatchApplier.php (records the class and its aliases after apply()),
//     PatchRegistry.php (skips applied patches, dependencies first)
//   app/code/Magento/Customer/Setup/Patch/Data/DefaultCustomerGroupsAndAttributes.php,
//     UpdateDefaultCustomerGroupInConfig.php (depends on the former)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Declarative schema and patches during setup:upgrade',
  text: {
    upgrade: { label: 'setup:upgrade', sub: 'bin/magento' },
    diff: { label: 'Schema diff', sub: 'declared vs database' },
    schemaPatch: { label: 'Schema patches', sub: 'SchemaPatchInterface' },
    dataPatch: { label: 'Data patches', sub: 'DataPatchInterface' },
    schemaXml: { label: 'db_schema.xml', sub: 'every module' },
    whitelist: { label: 'db_schema_whitelist.json', sub: 'what may be dropped' },
    db: { label: 'MySQL', sub: 'tables, keys, indexes' },
    patchList: { label: 'patch_list', sub: 'patches already applied' },
  },
  edges: [
    ['upgrade', 'diff'],
    ['diff', 'schemaPatch'],
    ['schemaPatch', 'dataPatch'],
    ['schemaXml', 'diff'],
    ['whitelist', 'diff'],
    ['diff', 'db'],
    ['schemaPatch', 'patchList'],
    ['dataPatch', 'patchList'],
  ],
  wide: {
    viewBox: '0 0 1000 420',
    nodes: {
      upgrade: { x: 110, y: 70, w: 190 },
      diff: { x: 370, y: 70, w: 210 },
      schemaPatch: { x: 630, y: 70, w: 200 },
      dataPatch: { x: 880, y: 70, w: 200 },
      schemaXml: { x: 250, y: 220, w: 190 },
      whitelist: { x: 500, y: 220, w: 210 },
      db: { x: 370, y: 360, w: 190 },
      patchList: { x: 760, y: 360, w: 200 },
    },
  },
  narrow: {
    viewBox: '0 0 400 430',
    nodes: {
      upgrade: { x: 200, y: 34, w: 190, h: 44 },
      schemaXml: { x: 104, y: 118, w: 180, h: 48 },
      whitelist: { x: 296, y: 118, w: 186, h: 48 },
      diff: { x: 200, y: 210, w: 200, h: 48 },
      db: { x: 104, y: 300, w: 180, h: 48 },
      schemaPatch: { x: 296, y: 300, w: 186, h: 48 },
      patchList: { x: 104, y: 392, w: 180, h: 48 },
      dataPatch: { x: 296, y: 392, w: 186, h: 48 },
    },
  },
});

export const declarativeSchema: Lesson<FlowState> = {
  id: 'declarative-schema',
  title: 'Declarative Schema & Patches',
  summary:
    'How modules declare their tables as a desired state in db_schema.xml, how setup:upgrade reconciles the database with it, and how patches handle data and one-off changes.',
  minutes: 7,
  learn: [
    'How db_schema.xml declares the desired state of a table',
    'What setup:upgrade does with it',
    'Why the whitelist exists and what it protects',
    'Schema patches and data patches',
    'How patch_list makes patches run once, in dependency order',
  ],
  ...flow,
  steps: [
    {
      title: 'State, not migrations',
      kind: 'Concept',
      body: [
        'Laravel and Doctrine migrations are ordered scripts. A Magento module instead declares what its tables **should look like** in `etc/db_schema.xml`.',
        '`bin/magento setup:upgrade` compares that declaration with the live database and generates the DDL to close the gap. Anything that is not structure goes into **patches**.',
      ],
      scene: { active: ['upgrade', 'diff', 'schemaXml', 'db'] },
    },
    {
      title: 'A table declaration',
      kind: 'Code',
      body: [
        'Each `<table>` lists its columns, constraints and indexes. `xsi:type` gives the column type; `identity="true"` means auto-increment.',
        "`engine` defaults to `innodb`. Several modules may declare the same table; their declarations are merged, which is how a module adds a column to someone else's table.",
      ],
      scene: { active: ['schemaXml'] },
      code: {
        file: 'Magento/Customer/etc/db_schema.xml (excerpt)',
        lang: 'xml',
        snippet: `<table name="customer_group" resource="default" engine="innodb" comment="Customer Group">
    <column xsi:type="int" name="customer_group_id" unsigned="true" nullable="false" identity="true"/>
    <column xsi:type="varchar" name="customer_group_code" nullable="false" length="32"/>
    <column xsi:type="int" name="tax_class_id" unsigned="true" nullable="false" default="0"/>
    <constraint xsi:type="primary" referenceId="PRIMARY">
        <column name="customer_group_id"/>
    </constraint>
</table>`,
        focus: [1, 2, 5],
      },
      learn: 0,
    },
    {
      title: 'Diff and apply',
      kind: 'Flow',
      body: [
        'During `setup:upgrade` Magento reads every enabled module\'s `db_schema.xml`, builds the declared schema, reads the actual one from MySQL and applies the difference: create, modify or drop tables, columns, indexes and keys.',
        '`--dry-run=1` writes the planned SQL to `var/log/dry-run-installation.log` instead of running it.',
      ],
      scene: { active: ['upgrade', 'schemaXml', 'diff', 'db'], packet: 'diff', packetLabel: 'ALTER TABLE …' },
      learn: 1,
    },
    {
      title: 'The whitelist',
      kind: 'Code',
      body: [
        'Removing a column from the XML drops it, data included. To avoid dropping tables created by old install scripts, Magento only drops an element listed in some module\'s `db_schema_whitelist.json`.',
        'Generate it whenever you change `db_schema.xml`: `bin/magento setup:db-declaration:generate-whitelist --module-name=Vendor_Module`.',
      ],
      scene: { active: ['whitelist', 'diff'], match: 'whitelist' },
      code: {
        file: 'Magento/Customer/etc/db_schema_whitelist.json (excerpt)',
        lang: 'js',
        snippet: `"customer_group": {
    "column": {
        "customer_group_id": true,
        "customer_group_code": true,
        "tax_class_id": true
    },
    "constraint": { "PRIMARY": true }
}`,
        focus: [2, 3, 4, 5],
      },
      learn: 2,
    },
    {
      title: 'Renaming a column',
      kind: 'Code',
      body: [
        'A declared state has no "rename" step: a new name looks like one column removed and another added. `onCreate="migrateDataFrom(old)"` copies the old column\'s data when the new one is created.',
        'The old column is then dropped, provided it is whitelisted.',
      ],
      scene: { active: ['schemaXml', 'whitelist', 'diff', 'db'] },
      code: {
        file: 'etc/db_schema.xml (example)',
        lang: 'xml',
        snippet: `<column xsi:type="varchar" name="label" length="64"
        onCreate="migrateDataFrom(title)"/>`,
        focus: [2],
      },
    },
    {
      title: 'Patches',
      kind: 'Code',
      body: [
        'A **data patch** changes data: default rows, configuration, EAV attributes. A **schema patch** makes structural changes the XML cannot express. Both live in `Setup/Patch/` and implement `apply()`.',
        "`Magento_Customer` creates its default groups (NOT LOGGED IN, General, Wholesale, Retailer) in a data patch.",
      ],
      scene: { active: ['schemaPatch', 'dataPatch'] },
      code: {
        file: 'Customer\\Setup\\Patch\\Data\\DefaultCustomerGroupsAndAttributes::apply() (excerpt)',
        lang: 'php',
        snippet: `$this->moduleDataSetup->getConnection()->insertForce(
    $this->moduleDataSetup->getTable('customer_group'),
    ['customer_group_id' => 1, 'customer_group_code' => 'General', 'tax_class_id' => 3]
);`,
        focus: [1, 3],
      },
      learn: 3,
    },
    {
      title: 'Once, in order',
      kind: 'Code',
      body: [
        'After a patch runs, its class name goes into the `patch_list` table and it never runs again. `getDependencies()` names patches that must run first; `getAliases()` lists its previous class names, which are recorded too.',
        '`setup:upgrade` applies the declarative schema, then schema patches, then data patches.',
      ],
      scene: { active: ['upgrade', 'diff', 'schemaPatch', 'dataPatch', 'patchList'], packet: 'patchList' },
      code: {
        file: 'Customer\\Setup\\Patch\\Data\\UpdateDefaultCustomerGroupInConfig (excerpt)',
        lang: 'php',
        snippet: `public static function getDependencies()
{
    return [
        DefaultCustomerGroupsAndAttributes::class,
    ];
}`,
        focus: [4],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        '**db_schema.xml** declares the target, `setup:upgrade` diffs and applies it, the **whitelist** guards drops. **Patches** handle data and one-off changes, once each, tracked in `patch_list`.',
        'Next: the EAV tables many of those patches populate.',
      ],
      scene: { active: ['upgrade', 'diff', 'schemaPatch', 'dataPatch', 'schemaXml', 'whitelist', 'db', 'patchList'] },
    },
  ],
};
