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
