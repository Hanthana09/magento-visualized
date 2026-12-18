/** Site-wide constants shared by the app and the build scripts. */
export const SITE = {
  name: 'E-Com',
  tagline: 'Magento 2 architecture, animated',
  description:
    'Animated, step-by-step lessons on Magento 2 / Adobe Commerce architecture: request flow, DI, plugins, data layer, frontend, caching and checkout.',
  /** Every lesson is checked against this Magento Open Source tag. */
  magentoVersion: '2.4.7',
  repo: 'https://github.com/Hanthana09/magento-visualized',
  /** Shown in the sidebar footer and on share pages. */
  author: 'Namal Dissanayake, Senior Software Engineer',
  /** Wording from Adobe's trademark guidelines for training publications. */
  disclaimer: 'THIS SITE IS NOT AUTHORIZED, ENDORSED OR SPONSORED BY ADOBE, PUBLISHER OF MAGENTO.',
  attribution:
    'Adobe, Magento and Adobe Commerce are either registered trademarks or trademarks of Adobe in the United States and/or other countries.',
} as const;

/** A pre-filled GitHub issue for reporting a mistake in a lesson step. */
export function reportErrorUrl(lessonId: string, lessonTitle: string, step: number, stepTitle: string): string {
  const title = `Error in "${lessonTitle}", step ${step}`;
  const body = [
    `**Lesson:** ${lessonTitle} (\`${lessonId}\`), step ${step}: ${stepTitle}`,
    `**Link:** #/${lessonId}/${step}`,
    `**Magento version the course targets:** ${SITE.magentoVersion}`,
    '',
    '**What is wrong:**',
    '',
    '**What it should say (with a link to the core source if you can):**',
    '',
  ].join('\n');
  const q = new URLSearchParams({ title, body, labels: 'content-error' });
  return `${SITE.repo}/issues/new?${q.toString()}`;
}
