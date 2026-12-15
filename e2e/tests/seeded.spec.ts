import { expect, test } from '@playwright/test';
import { SEEDED_URL, expectPage, rowTitles, screen } from './helpers';

// Runs against a fresh 25-ticket seed. Tests change the data, so they run in this order.
test.describe.configure({ mode: 'serial' });
test.use({ baseURL: SEEDED_URL });

test('fresh seed pages 10 / 10 / 5 with Hebrew RTL layout', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.getByRole('heading', { name: 'פניות שירות' })).toBeVisible();

  const ui = screen(page);
  await expectPage(page, 'עמוד 1 מתוך 3', 10);
  await expect(ui.previous).toBeDisabled();
  await ui.next.click();
  await expectPage(page, 'עמוד 2 מתוך 3', 10);
  await ui.next.click();
  await expectPage(page, 'עמוד 3 מתוך 3', 5);
  await expect(ui.next).toBeDisabled();
  await ui.previous.click();
  await expectPage(page, 'עמוד 2 מתוך 3', 10);
});

test('search חשבונית with פתוחה shows only חשבונית חסרה; closing it removes it', async ({ page }) => {
  await page.goto('/');
  const ui = screen(page);
  await expectPage(page, 'עמוד 1 מתוך 3', 10);

  await ui.searchInput.fill('חשבונית');
  await ui.statusFilter.selectOption({ label: 'פתוחה' });
  await ui.searchButton.click();
  await expectPage(page, 'עמוד 1 מתוך 1', 1);
  expect(await rowTitles(page)).toEqual(['חשבונית חסרה']);
  const row = ui.rows.first();
  await expect(row).toContainText('16/11/2026');
  await expect(row).toContainText('לא קיבלתי חשבונית עבור ההזמנה האחרונה');

  const patch = page.waitForResponse((response) => response.url().endsWith('/api/tickets/status') && response.request().method() === 'PATCH');
  await row.getByRole('combobox', { name: /^סטטוס פנייה \d+$/ }).selectOption({ label: 'סגורה' });
  expect((await patch).status()).toBe(200);
  await expect(page.getByText('לא נמצאו פניות')).toBeVisible();
  await expect(ui.rows).toHaveCount(0);
  await expect(ui.pageLabel).toHaveText('עמוד 1 מתוך 1');
});

test('invalid form submissions send no request and show field errors', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (request) => {
    // Only creation counts: list reads are POST /api/tickets/search and are expected.
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/tickets') posts.push(request.url());
  });
  await page.goto('/');
  const ui = screen(page);
  await expectPage(page, 'עמוד 1 מתוך 3', 10);

  await ui.titleInput.fill('  ab  ');
  await ui.descriptionInput.fill('x'.repeat(2001));
  await ui.createButton.click();
  await expect(ui.titleInput).toHaveAttribute('aria-invalid', 'true');
  await expect(ui.titleInput).toBeFocused();
  await expect(page.getByText('הכותרת חייבת להכיל בין 3 ל־100 תווים')).toBeVisible();
  await expect(page.getByText('התיאור יכול להכיל עד 2,000 תווים')).toBeVisible();

  await ui.titleInput.fill('   ');
  await ui.descriptionInput.fill('');
  await ui.createButton.click();
  await expect(page.getByText('יש להזין כותרת')).toBeVisible();
  await expect(ui.descriptionInput).not.toHaveAttribute('aria-invalid', 'true');

  expect(posts).toEqual([]);
});

test('creating from a filtered later page resets filters and shows the new ticket first', async ({ page }) => {
  await page.goto('/');
  const ui = screen(page);
  await expectPage(page, 'עמוד 1 מתוך 3', 10);

  await ui.searchInput.fill('ה');
  await ui.searchInput.press('Enter');
  await expect(ui.pageLabel).toHaveText('עמוד 1 מתוך 2');
  await ui.next.click();
  await expect(ui.pageLabel).toHaveText('עמוד 2 מתוך 2');

  const title = `פנייה מבדיקת דפדפן ${Date.now()}`;
  await ui.titleInput.fill(`  ${title}  `);
  await ui.descriptionInput.fill('נוצרה מעמוד מסונן');
  const created = page.waitForResponse((response) => response.url().endsWith('/api/tickets') && response.request().method() === 'POST');
  await ui.createButton.click();
  expect((await created).status()).toBe(201);

  await expectPage(page, 'עמוד 1 מתוך 3', 10);
  expect((await rowTitles(page))[0]).toBe(title);
  await expect(ui.rows.first().getByRole('combobox')).toHaveValue('open');
  await expect(ui.searchInput).toHaveValue('');
  await expect(ui.statusFilter).toHaveValue('');
  await expect(ui.titleInput).toHaveValue('');
  await expect(ui.descriptionInput).toHaveValue('');
  await expect(page.getByText('הפנייה נוצרה בהצלחה')).toBeVisible();
});

test('desktop puts the form on the right of the table; narrow screens stack it above', async ({ page }) => {
  await page.goto('/');
  await expect(screen(page).rows).toHaveCount(10);
  const form = page.getByRole('heading', { name: 'פנייה חדשה' });
  const table = page.getByRole('table');

  const formBox = (await form.boundingBox())!;
  const tableBox = (await table.boundingBox())!;
  expect(formBox.x).toBeGreaterThan(tableBox.x + tableBox.width - 1);

  await page.setViewportSize({ width: 390, height: 844 });
  const narrowForm = (await form.boundingBox())!;
  const narrowTable = (await table.boundingBox())!;
  expect(narrowForm.y).toBeLessThan(narrowTable.y);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('Swagger UI loads through the proxy and Try it out works', async ({ page }) => {
  await page.goto('/api/docs/');
  await expect(page.locator('.opblock')).toHaveCount(3);
  // No GET operation: every parameter travels in a JSON body.
  await expect(page.locator('.opblock-get')).toHaveCount(0);
  await expect(page.locator('.opblock-post .opblock-summary-path')).toHaveText(['/tickets/search', '/tickets']);
  await expect(page.locator('.opblock-patch .opblock-summary-path')).toHaveText('/tickets/status');

  // The list operation is pre-filled with its documented example body.
  const search = page.locator('.opblock-post').filter({ has: page.locator('.opblock-summary-path', { hasText: /^\/tickets\/search$/ }) });
  await search.locator('.opblock-summary').click();
  await search.getByRole('button', { name: 'Execute' }).click();
  await expect(search.locator('.live-responses-table tbody .response-col_status').first()).toHaveText('200');
  await expect(search.locator('.live-responses-table tbody')).toContainText('"pageSize": 10');
});
