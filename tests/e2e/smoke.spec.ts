import { expect, test } from '@playwright/test'

test('page title contains Roj', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Roj/)
})
