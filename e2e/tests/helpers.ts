import { expect, type Page } from '@playwright/test';

export const SEEDED_URL = process.env.SEEDED_URL ?? 'http://localhost:8080';
export const FIXTURE_URL = process.env.FIXTURE_URL ?? '';

export function screen(page: Page) {
  return {
    searchInput: page.getByLabel('חיפוש בכותרת'),
    statusFilter: page.getByLabel('סינון לפי סטטוס'),
    searchButton: page.getByRole('button', { name: 'חפש' }),
    pageLabel: page.getByText(/^עמוד \d+( מתוך \d+)?$/),
    next: page.getByRole('button', { name: 'הבא' }),
    previous: page.getByRole('button', { name: 'הקודם' }),
    rows: page.locator('tbody tr'),
    titleInput: page.getByLabel('כותרת', { exact: true }),
    descriptionInput: page.getByLabel('תיאור', { exact: true }),
    createButton: page.getByRole('button', { name: 'צור פנייה' }),
  };
}

/** Titles of the visible rows, in display order. */
export async function rowTitles(page: Page): Promise<string[]> {
  return page.locator('tbody tr td:nth-child(2) > div:first-child').allTextContents();
}

export async function expectPage(page: Page, label: string, rowCount: number) {
  const ui = screen(page);
  await expect(ui.pageLabel).toHaveText(label);
  await expect(ui.rows).toHaveCount(rowCount);
}
