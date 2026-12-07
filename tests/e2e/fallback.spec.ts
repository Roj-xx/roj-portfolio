import { expect, test } from '@playwright/test'
import { content } from '../../src/content'

// Runs in the `chromium` project: WebGL disabled -> tier `none` -> flat page.
test('no WebGL: hero, v1 chapters, no 3D link', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('A story unfolds.')).toBeVisible()
  await expect(page.locator('h1')).toHaveText(content.name)
  for (const id of ['origin', 'projects', 'experience', 'honours', 'contact']) await expect(page.locator('#' + id)).toHaveCount(1)
  await expect(page.getByText('Try the 3D version')).toHaveCount(0)
})
