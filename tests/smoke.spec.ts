import { expect, test, type Page } from '@playwright/test';
import { curriculum } from '../src/curriculum';

/** Fails the test on any console error or uncaught exception. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

async function noHorizontalOverflow(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, 'page scrolls horizontally').toBeLessThanOrEqual(client);
}

/** Playable lessons, read from the sidebar (it is in the DOM even when hidden on mobile). */
async function playableLessons(page: Page): Promise<string[]> {
  await page.goto('/#/');
  await expect(page.locator('.step-card h2')).toBeVisible();
  const hrefs = await page.locator('.sidebar a.lesson-link').evaluateAll((as) =>
    as.map((a) => a.getAttribute('href') ?? ''),
  );
  return hrefs.map((h) => h.replace(/^#\//, '').split('/')[0]);
}

async function expectStep(page: Page, n: number, total: number) {
  await expect(page.locator('.step-meta').first()).toContainText(`Step ${n} of ${total}`);
  const title = await page.locator('.pill').nth(n - 1).getAttribute('title');
  await expect(page.locator('.step-card h2')).toHaveText(title ?? '');
  await expect(page.locator('svg.scene')).toBeVisible();
  // Code panels get Shiki colours once the highlighter loads.
  if ((await page.locator('.code-panel').count()) > 0) {
    await expect(page.locator('.code-panel pre span[style*="color"]').first()).toBeAttached();
  }
  await noHorizontalOverflow(page);
}

test('every lesson id in the curriculum is unique', () => {
  const ids = curriculum.flatMap((c) => c.lessons.map((l) => l.id));
  expect(new Set(ids).size).toBe(ids.length);
});

// One test per curriculum lesson so they run in parallel; unwritten ("soon") lessons are skipped.
for (const id of curriculum.flatMap((c) => c.lessons.map((l) => l.id))) {
  test(`lesson ${id}: every step renders, forward and back, without errors`, async ({ page }) => {
    const errors = watchErrors(page);
    const playable = await playableLessons(page);
    test.skip(!playable.includes(id), 'lesson not written yet');

    await page.goto(`/#/${id}/1`);
    const total = await page.locator('.pill').count();
    expect(total, `${id} has steps`).toBeGreaterThan(0);

    for (let n = 1; n <= total; n++) {
      await expectStep(page, n, total);
      if (n < total) await page.keyboard.press('ArrowRight');
    }
    await expect(page).toHaveURL(new RegExp(`#/${id}/${total}$`));

    for (let n = total - 1; n >= 1; n--) {
      await page.keyboard.press('ArrowLeft');
      await expectStep(page, n, total);
    }

    // Direct links to each step work too.
    for (let n = 1; n <= total; n++) {
      await page.goto(`/#/${id}/${n}`);
      await expectStep(page, n, total);
    }
    expect(errors).toEqual([]);
  });
}

test('Space toggles autoplay, which advances one step at a time', async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  const [id] = await playableLessons(page);
  await page.goto(`/#/${id}/1`);
  const play = page.locator('.btn.play');
  await expect(play).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('Space');
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(15_000); // longer than the maximum dwell
  await expect(page).toHaveURL(new RegExp(`#/${id}/2$`));

  await page.keyboard.press('Space');
  await expect(play).toHaveAttribute('aria-pressed', 'false');
  await page.clock.runFor(30_000);
  await expect(page).toHaveURL(new RegExp(`#/${id}/2$`));
  expect(errors).toEqual([]);
});

test('primitives gallery renders', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/dev/primitives');
  await expect(page.locator('svg.scene')).toBeVisible();
  await expect(page.locator('.stack .node')).toHaveCount(3);
  await page.getByRole('button', { name: 'Pop frame' }).click();
  await expect(page.locator('.stack .node')).toHaveCount(2);
  await expect(page.locator('.table-row')).toHaveCount(4);
  await expect(page.locator('.group')).toHaveCount(1);
  await expect(page.locator('.callout')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('playground runs the plugin chain and reacts to edits', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/playground');
  const result = page.getByTestId('pg-result');
  await expect(result).toHaveText('113'); // lesson example: (100 − 10) × 1.2 + 5
  await expect(page.getByTestId('pg-trace').locator('li')).toHaveCount(5);

  await page.getByRole('checkbox', { name: 'calls $proceed' }).uncheck();
  await expect(result).toHaveText('0'); // Logger now returns without calling $proceed

  await page.getByLabel('Load a preset').selectOption({ label: 'No sortOrder runs first' });
  await expect(result).toHaveText('245'); // (100 × 1.2) × 2 + 5
  await page.getByRole('button', { name: '+ Add plugin' }).click();
  await expect(page.locator('.pg-plugin')).toHaveCount(3);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('EAV explorer builds SQL and reacts to store and filters', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/playground/eav');
  await expect(page.getByTestId('eav-items')).toHaveText('4');
  await expect(page.getByTestId('eav-unions')).toHaveText('2'); // name (varchar) + status (int)
  await expect(page.getByTestId('eav-joins')).toHaveText('0');

  await page.getByRole('radio', { name: 'store view 1' }).check();
  await expect(page.getByTestId('eav-result')).toContainText('Basic T-Shirt');

  await page.getByRole('button', { name: '+ Add filter' }).click(); // status = first option ('1')
  await expect(page.getByTestId('eav-joins')).toHaveText('2');
  await expect(page.getByTestId('eav-items')).toHaveText('3'); // product 2 is disabled in store view 1

  await page.getByRole('link', { name: 'Plugin chain' }).click();
  await expect(page.getByTestId('pg-result')).toHaveText('113');
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('exercises: a quiz explains answers, scores and records the best score', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/exercises');
  await expect(page.locator('.ex-card')).toHaveCount(30);
  await page.locator('.ex-card').first().click();
  const questions = page.locator('.question');
  const n = await questions.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < n; i++) {
    await questions.nth(i).locator('.option').first().click();
    await expect(questions.nth(i).locator('.why')).toBeVisible();
    await expect(questions.nth(i).locator('.option.right')).toHaveCount(1);
  }
  await expect(page.locator('.quiz-foot')).toContainText(/You scored \d+\/\d+/);
  await page.getByRole('link', { name: '← All exercises' }).click();
  await expect(page.locator('.ex-card em').first()).toContainText(/Best \d+\/\d+/);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('the last step of a lesson links to its quiz', async ({ page }) => {
  await page.goto('/#/plugins/1');
  const total = await page.locator('.pill').count();
  await page.goto(`/#/plugins/${total}`);
  await page.getByRole('link', { name: /Test yourself/ }).click();
  await expect(page).toHaveURL(/#\/exercises\/plugins$/);
});

test('reference: glossary terms link from lessons and back', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/object-manager/1');
  const term = page.locator('.step-card a.term').first();
  await expect(term).toBeVisible();
  await term.click();
  await expect(page).toHaveURL(/#\/reference\/[a-z-]+$/);
  await expect(page.locator('.term-row.on')).toHaveCount(1);
  await page.getByLabel('Filter glossary terms').fill('changelog');
  await expect(page.locator('.term-row')).toHaveCount(1);
  await expect(page.locator('.cheat table').first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('Ctrl+K searches steps and navigates', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#/layered-architecture/1');
  await expect(page.locator('.step-card h2')).toBeVisible();
  await page.keyboard.press('Control+k');
  const input = page.getByPlaceholder('Search lessons, steps and terms…');
  await expect(input).toBeVisible();
  await input.fill('changelog');
  await page.keyboard.press('Enter');
  await expect(input).toBeHidden();
  await expect(page).not.toHaveURL(/layered-architecture/);
  expect(errors).toEqual([]);
});

test('"/" resumes at the last lesson and step visited', async ({ page }) => {
  await page.goto('/#/caching/3');
  await expect(page.locator('.step-meta').first()).toContainText('Step 3 of');
  await page.goto('/#/');
  await expect(page).toHaveURL(/#\/caching\/3$/);
});

test('page titles follow the route', async ({ page }) => {
  await page.goto('/#/plugins/2');
  await expect(page).toHaveTitle(/^Plugins.*\(step 2\) · Magento Visualized$/);
  await page.goto('/#/reference');
  await expect(page).toHaveTitle('Reference · Magento Visualized');
});

test('each step links to a pre-filled GitHub issue', async ({ page }) => {
  await page.goto('/#/caching/2');
  const href = await page.getByRole('link', { name: 'Report an error' }).getAttribute('href');
  const url = new URL(href ?? '');
  expect(url.pathname).toMatch(/\/issues\/new$/);
  expect(url.searchParams.get('title')).toContain('step 2');
  expect(url.searchParams.get('body')).toContain('#/caching/2');
});

test('below 1000 px the course menu opens as a drawer and navigates', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'the sidebar is always visible on desktop');
  await page.goto('/#/areas/1');
  const menu = page.getByRole('button', { name: 'Course menu' });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#course-menu')).toBeHidden();
  await menu.click();
  await expect(page.locator('#course-menu')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.locator('#course-menu').getByRole('link', { name: /Cache Types/ }).click();
  await expect(page).toHaveURL(/#\/caching\/1$/);
  await expect(page.locator('#course-menu')).toBeHidden();
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#course-menu')).toBeHidden();
  await expect(menu).toBeFocused();
});

test('static share pages describe each lesson and open the app', async ({ page, request }) => {
  const html = await (await request.get('/l/plugins/')).text();
  expect(html).toContain('<title>Plugins (Interceptors) · Magento Visualized</title>');
  expect(html).toContain('property="og:title"');
  await page.goto('/l/plugins/');
  await expect(page.locator('h1')).toHaveText('Plugins (Interceptors)');
  await page.getByRole('link', { name: /Start the animated lesson/ }).click();
  await expect(page).toHaveURL(/#\/plugins\/1$/);
  // A link copied from a step opens that step.
  await page.goto('/l/caching/?step=3');
  await expect(page).toHaveURL(/#\/caching\/3$/);
  await expect(page.locator('.step-meta').first()).toContainText('Step 3 of');
});
