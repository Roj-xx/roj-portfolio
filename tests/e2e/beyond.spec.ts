import { expect, test } from '@playwright/test'

// Project `chromium` (WebGL off): the flat page.
test('flat page: header sigil button and typing roj open the layer, Escape returns focus', async ({ page }) => {
  await page.goto('/')
  const opener = page.getByRole('button', { name: 'Beyond the office' })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Beyond the office' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { level: 3 })).toHaveCount(5)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.type('roj')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('flat page: keyboard-only open and Tab stays inside', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Beyond the office' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true)
  }
})
