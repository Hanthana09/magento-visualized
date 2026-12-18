import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** WCAG 2.1 A and AA rules from axe-core. */
async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n  ')}`);
  expect(summary, 'axe violations').toEqual([]);
}

const pages = [
  ['lesson with code', '/#/plugins/4'],
  ['lesson first step', '/#/request-lifecycle/1'],
  ['plugin playground', '/#/playground'],
  ['EAV explorer', '/#/playground/eav'],
  ['exercises index', '/#/exercises'],
  ['reference', '/#/reference'],
] as const;

for (const [name, url] of pages) {
  test(`a11y: ${name} has no WCAG A/AA violations`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('main h1').first()).toBeVisible();
    await page.waitForTimeout(500); // let entry animations and highlighting settle
    await axe(page);
  });
}

test('a11y: an answered quiz has no violations and focus moves to the explanation', async ({ page }) => {
  await page.goto('/#/exercises/plugins');
  const first = page.locator('.question').first();
  await first.locator('.option').first().click();
  await expect(first.locator('.why')).toBeFocused();
  await axe(page);
});

test('a11y: the lesson is usable with the keyboard alone', async ({ page }) => {
  await page.goto('/#/areas/1');
  await expect(page.locator('.step-card h2')).toBeVisible();
  // Skip link is the first tab stop and moves focus to the content.
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await expect(page).toHaveURL(/#\/areas\/1$/);
  // Arrow keys step through the lesson; the live region announces the step.
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.sr-only[aria-live]')).toContainText('Step 2 of');
  await expect(page.locator('.pill[aria-current="step"]')).toHaveCount(1);
});

test('reduced motion: scenes jump to the end state with no running animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/request-lifecycle/1');
  await expect(page.locator('svg.scene')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.step-meta').first()).toContainText('Step 3 of');
  // Give framer one frame, then nothing may still be animating.
  await page.waitForTimeout(50);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
  const opacities = await page.locator('svg.scene g.node').evaluateAll((gs) =>
    gs.map((g) => getComputedStyle(g).opacity),
  );
  expect(opacities.every((o) => o === '1' || o === '0.45')).toBe(true);
});
