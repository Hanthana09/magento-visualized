// Verified against Magento 2.4.7 (tag 2.4.7, magento/magento2):
//   app/code/Magento/Catalog/etc/communication.xml, queue_publisher.xml, queue_topology.xml (exchange "magento"),
//     queue_consumer.xml, crontab.xml (product_action_attribute.update)
//   app/code/Magento/Catalog/Controller/Adminhtml/Product/Action/Attribute/Save.php::publish (bulk operations
//     per chunk of product ids), app/code/Magento/AsynchronousOperations/Model/BulkManagement.php::scheduleBulk
//     ($this->publisher->publish($topicName, $operations))
//   lib/internal/Magento/Framework/MessageQueue/DefaultValueProvider.php (queue/default_connection, else amqp
//     when configured, else db), app/code/Magento/MysqlMq/etc/db_schema.xml (queue, queue_message,
//     queue_message_status)
//   app/code/Magento/MessageQueue/etc/crontab.xml (group consumers: consumers_runner every minute),
//     Model/Cron/ConsumersRunner.php (env.php cron_consumers_runner: cron_run, max_messages default 10000,
//     consumers; spawns bin/magento queue:consumers:start)
//   app/code/Magento/Cron/etc/di.xml (crontab task: bin/magento cron:run), lib/internal/Magento/Framework/
//     Crontab/CrontabManager.php (* * * * *), Cron/Console/Command (cron:run, cron:install, cron:remove)
//   app/code/Magento/Cron/etc/crontab/events.xml (event "default"), Observer/ProcessCronQueueObserver.php
//     (per group: cleanupJobs, generateSchedules, processPendingJobs), etc/cron_groups.xml (default group:
//     schedule_generate_every 15, schedule_ahead_for 20, schedule_lifetime 15), etc/db_schema.xml
//     (cron_schedule), Model/Schedule.php (pending, running, success, missed, error)
import type { Lesson } from '../types';
import { makeFlowScene, type FlowState } from '../scene/flow';

const flow = makeFlowScene<FlowState>({
  ariaLabel: 'Message queues and cron: publishers, queues, consumers and the cron schedule',
  text: {
    admin: { label: 'Admin action', sub: 'update attributes of 5,000 products' },
    publisher: { label: 'Publisher', sub: 'publish(topic, message)' },
    queue: { label: 'Queue', sub: 'MySQL tables or RabbitMQ' },
    consumer: { label: 'Consumer', sub: 'queue:consumers:start' },
    handler: { label: 'Handler', sub: 'Consumer::process()' },
    crontab: { label: 'System crontab', sub: '* * * * * bin/magento cron:run' },
    schedule: { label: 'cron_schedule', sub: 'pending → running → success' },
    jobs: { label: 'crontab.xml jobs', sub: 'indexers, cleanups, emails…' },
    runner: { label: 'consumers_runner', sub: 'cron job, every minute' },
  },
  edges: [
    ['admin', 'publisher'],
    ['publisher', 'queue'],
    ['queue', 'consumer'],
    ['consumer', 'handler'],
    ['crontab', 'schedule'],
    ['schedule', 'jobs'],
    ['schedule', 'runner'],
    ['runner', 'consumer'],
  ],
  wide: {
    viewBox: '0 0 1000 400',
    groups: {
      mq: { x: 20, y: 18, w: 960, h: 112, label: 'message queue' },
      cron: { x: 20, y: 200, w: 960, h: 186, label: 'cron' },
    },
    nodes: {
      admin: { x: 125, y: 74, w: 190 },
      publisher: { x: 365, y: 74, w: 190 },
      queue: { x: 605, y: 74, w: 190 },
      consumer: { x: 855, y: 74, w: 190 },
      handler: { x: 640, y: 168, w: 180, h: 44 },
      crontab: { x: 125, y: 290, w: 210 },
      schedule: { x: 400, y: 290, w: 210 },
      jobs: { x: 640, y: 340, w: 200 },
      runner: { x: 855, y: 260, w: 190 },
    },
  },
  narrow: {
    viewBox: '0 0 400 470',
    hideEdges: ['runner>consumer'],
    groups: {
      mq: { x: 6, y: 6, w: 388, h: 182, label: 'queue' },
      cron: { x: 6, y: 252, w: 388, h: 212, label: 'cron' },
    },
    nodes: {
      admin: { x: 104, y: 56, w: 186, h: 46 },
      publisher: { x: 296, y: 56, w: 186, h: 46 },
      queue: { x: 296, y: 140, w: 186, h: 46 },
      consumer: { x: 104, y: 140, w: 186, h: 46 },
      handler: { x: 104, y: 218, w: 186, h: 40 },
      crontab: { x: 104, y: 310, w: 186, h: 46 },
      schedule: { x: 296, y: 310, w: 186, h: 46 },
      jobs: { x: 296, y: 410, w: 186, h: 46 },
      runner: { x: 104, y: 410, w: 186, h: 46 },
    },
  },
});

export const queuesCron: Lesson<FlowState> = {
  id: 'queues-cron',
  title: 'Message Queues & Cron',
  summary:
    'How Magento moves slow work out of the request: topics, publishers, queues and consumers, and the cron system that schedules jobs and keeps consumers running.',
  minutes: 7,
  learn: [
    'Why slow work leaves the request',
    'The four queue XML files: topic, publisher, topology, consumer',
    'MySQL queues compared with RabbitMQ',
    'How cron turns crontab.xml into cron_schedule rows',
    'How consumers are started by cron or by a supervisor',
  ],
  ...flow,
  steps: [
    {
      title: 'Work outside the request',
      kind: 'Concept',
      body: [
        "Some work is too slow for a web request: updating an attribute on 5,000 products, sending emails, exporting data. Magento has two tools for it: **message queues** for work triggered by an event, and **cron** for work on a timetable.",
        'Both run in CLI processes, not in PHP-FPM, so the admin gets an answer in milliseconds and the work happens next.',
      ],
      scene: { active: ['admin', 'queue', 'crontab', 'schedule'], groups: ['mq', 'cron'] },
      learn: 0,
    },
    {
      title: 'Publishing a message',
      kind: 'Code',
      body: [
        "The admin's \"Update attributes\" mass action does not touch the products. It splits the ids into chunks, wraps each chunk in a bulk operation and publishes it to the topic `product_action_attribute.update`.",
        'The request then returns with "Message is added to queue", and progress shows in System > Action Logs > Bulk Actions.',
      ],
      scene: { active: ['admin', 'publisher', 'queue'], groups: ['mq'], packet: 'queue', packetLabel: 'operation' },
      code: {
        file: 'Magento\\AsynchronousOperations\\Model\\BulkManagement::scheduleBulk() (excerpt)',
        lang: 'php',
        snippet: `$this->publisher->publish($topicName, $operations);`,
        focus: [1],
      },
    },
    {
      title: 'Four XML files',
      kind: 'Code',
      body: [
        '`communication.xml` declares the **topic** and its message type. `queue_publisher.xml` says the topic may be published, `queue_topology.xml` binds it through an exchange to a **queue**, and `queue_consumer.xml` names the **consumer** and its handler.',
        'Splitting them lets one topic feed several queues, or be routed differently, without touching the publishing code.',
      ],
      scene: { active: ['publisher', 'queue', 'consumer', 'handler'], groups: ['mq'] },
      code: {
        file: 'Magento/Catalog/etc (excerpts)',
        lang: 'xml',
        snippet: `<topic name="product_action_attribute.update" request="Magento\\AsynchronousOperations\\Api\\Data\\OperationInterface"/>

<publisher topic="product_action_attribute.update"/>

<exchange name="magento">
    <binding id="updateBinding" topic="product_action_attribute.update" destination="product_action_attribute.update"/>
</exchange>

<consumer name="product_action_attribute.update" queue="product_action_attribute.update"
          handler="Magento\\Catalog\\Model\\Attribute\\Backend\\Consumer::process"/>`,
        focus: [1, 6, 9, 10],
      },
      learn: 1,
    },
    {
      title: 'MySQL or RabbitMQ',
      kind: 'Concept',
      body: [
        'Without broker settings, queues use the **db** connection: messages are rows in `queue_message`, with per-queue state in `queue_message_status`. When `env.php` configures `queue/amqp`, the default connection becomes **amqp**, meaning RabbitMQ.',
        'The XML stays the same either way; RabbitMQ adds real exchanges, pushes messages to consumers and handles much higher throughput.',
      ],
      scene: { active: ['queue'], groups: ['mq'] },
      learn: 2,
    },
    {
      title: 'One crontab line',
      kind: 'Code',
      body: [
        "The server needs a single system crontab entry: `bin/magento cron:run` every minute (`cron:install` writes it). Each run reads every module's `crontab.xml`, grouped into cron groups such as `default`, `index` and `consumers`.",
        'For each group it cleans up old history, writes upcoming runs into `cron_schedule` as `pending` rows (by default up to 20 minutes ahead), then runs the rows whose time has come.',
      ],
      scene: { active: ['crontab', 'schedule', 'jobs'], groups: ['cron'], packet: 'schedule' },
      code: {
        file: 'Magento/Catalog/etc/crontab.xml (excerpt)',
        lang: 'xml',
        snippet: `<group id="default">
    <job name="catalog_index_refresh_price" instance="Magento\\Catalog\\Cron\\RefreshSpecialPrices" method="execute">
        <schedule>0 * * * *</schedule>
    </job>`,
        focus: [2, 3],
      },
      learn: 3,
    },
    {
      title: 'cron_schedule',
      kind: 'Concept',
      body: [
        'Each row is one planned run of one job: `job_code`, `scheduled_at`, `executed_at`, `finished_at` and a `status` of `pending`, `running`, `success`, `missed` or `error`, with the error text in `messages`.',
        'It is the first place to look when "cron does not work": no new rows means the crontab line is missing; piles of `missed` mean runs are too slow or too rare.',
      ],
      scene: { active: ['schedule', 'jobs'], groups: ['cron'] },
    },
    {
      title: 'Who starts consumers',
      kind: 'Concept',
      body: [
        'A consumer is a long-running CLI process: `bin/magento queue:consumers:start <name>`. By default the `consumers_runner` cron job starts any consumer that is not already running, and each stops after `max_messages` (10,000 unless set).',
        'Busy stores often set `cron_consumers_runner/cron_run` to false in `env.php` and keep consumers alive with a process supervisor instead.',
      ],
      scene: { active: ['schedule', 'runner', 'consumer', 'handler'], groups: ['mq', 'cron'], packet: 'consumer' },
      code: {
        file: 'app/etc/env.php (example)',
        lang: 'php',
        snippet: `'cron_consumers_runner' => [
    'cron_run' => true,
    'max_messages' => 10000,
    'consumers' => [],   // empty = all consumers
],`,
        focus: [2, 3],
      },
      learn: 4,
    },
    {
      title: 'Recap',
      kind: 'Concept',
      body: [
        "**Publishers** send messages to a **topic**; the topology routes them to a **queue** in MySQL or RabbitMQ; a **consumer** process runs the handler. **Cron** runs every minute, plans jobs in `cron_schedule`, runs them, and by default starts the consumers too.",
        'Next: the admin area, its routes, menus and access control lists.',
      ],
      scene: {
        active: ['admin', 'publisher', 'queue', 'consumer', 'handler', 'crontab', 'schedule', 'jobs', 'runner'],
        groups: ['mq', 'cron'],
      },
    },
  ],
};
