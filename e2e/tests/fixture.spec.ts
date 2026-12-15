import { expect, test } from '@playwright/test';
import { FIXTURE_URL, expectPage, rowTitles, screen } from './helpers';

// Separate stack with an empty database: exactly 11 open tickets are created here through the API.
test.skip(!FIXTURE_URL, 'FIXTURE_URL is not set (run through compose.e2e.yaml)');
test.use({ baseURL: FIXTURE_URL });

test.beforeAll(async ({ request }) => {
  const existing = await request.post(`${FIXTURE_URL}/api/tickets/search`, { data: {} });
  expect((await existing.json()).total).toBe(0);
  for (let index = 1; index <= 11; index += 1) {
    const response = await request.post(`${FIXTURE_URL}/api/tickets`, { data: { title: `פנייה פתוחה ${index}` } });
    expect(response.status()).toBe(201);
  }
});

test('closing the only row on page 2 falls back to page 1', async ({ page }) => {
  await page.goto('/');
  const ui = screen(page);
  await ui.statusFilter.selectOption({ label: 'פתוחה' });
  await ui.searchButton.click();
  await expectPage(page, 'עמוד 1 מתוך 2', 10);

  await ui.next.click();
  await expectPage(page, 'עמוד 2 מתוך 2', 1);
  expect(await rowTitles(page)).toEqual(['פנייה פתוחה 1']);

  await ui.rows.first().getByRole('combobox').selectOption({ label: 'סגורה' });
  await expectPage(page, 'עמוד 1 מתוך 1', 10);
  expect(await rowTitles(page)).not.toContain('פנייה פתוחה 1');
  await expect(ui.statusFilter).toHaveValue('open');
});
