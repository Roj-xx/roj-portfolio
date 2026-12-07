import { expect, test, type Page } from '@playwright/test'

// Project `flight` (WebGL on). Poll, never sleep.
const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const layer = (page: Page) => page.getByRole('dialog', { name: 'Beyond the office' })

test('typing roj opens the layer; Escape closes it and scroll is locked while open', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/')
  await ready(page)
  await page.keyboard.type('roj')
  await expect(layer(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  const y = await page.evaluate(() => scrollY)
  await page.mouse.wheel(0, 600)
  await page.keyboard.press('3') // chapter keys are ignored while it is open
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => scrollY)).toBe(y)
  await page.keyboard.press('Escape')
  await expect(layer(page)).toHaveCount(0)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('at Contact: no hint is shown; clicking the Core opens the layer', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#contact')
  await ready(page)
  const canvas = page.locator('.flight canvas')
  await expect.poll(() => canvas.evaluate((el) => Number((el as HTMLElement).dataset.cx) > 0), { timeout: 20000 }).toBe(true)
  await page.waitForTimeout(4500)
  await expect(page.getByRole('button', { name: /there.s more of me/ })).toHaveCount(0)
  const [cx, cy] = await canvas.evaluate((el) => [Number((el as HTMLElement).dataset.cx), Number((el as HTMLElement).dataset.cy)])
  const cb = (await canvas.boundingBox())!
  await page.mouse.click(cb.x + cx, cb.y + cy)
  await expect(layer(page)).toBeVisible()
})
