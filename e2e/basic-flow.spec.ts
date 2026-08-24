import { test, expect } from '@playwright/test';

test.describe('Basic Flow', () => {
  test('homepage loads and displays site title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/PropertyHub/);
  });

  test('navigation to admin works', async ({ page }) => {
    await page.goto('/');
    await page.goto('/admin/login');
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe('SearchFilter URL sync', () => {
  test.use({ bypassCSP: true });

  test('Min Price input reflects URL-driven filter change and does not resubmit stale value', async ({ page }) => {
    await page.goto('/');

    const searchForm = page.locator('form[aria-label="Search and filter properties"]');
    const minPrice = searchForm.locator('#minPrice');
    await expect(minPrice).toBeVisible();

    // Enter non-empty values for the price/bedroom filters.
    await minPrice.fill('500000');
    await searchForm.locator('#maxPrice').fill('2000000');
    await searchForm.locator('#bedrooms').selectOption('3');

    // Trigger a URL-driven filter change that clears these filters (Popular Search).
    await page.getByRole('button', { name: 'Downtown', exact: true }).click();

    // Inputs must reflect the cleared URL filters, not the stale values.
    await expect(minPrice).toHaveValue('');
    await expect(searchForm.locator('#maxPrice')).toHaveValue('');
    await expect(searchForm.locator('#bedrooms')).toHaveValue('');

    // Submitting must not reintroduce the stale value into the URL.
    await searchForm.getByRole('button', { name: /Search/i }).click();
    await expect(page).not.toHaveURL(/minPrice=500000/);
  });
});