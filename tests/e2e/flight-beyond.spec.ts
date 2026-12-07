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

test('at Contact: the whisper appears after 4 s idle and opens the layer; clicking the Core opens it too', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#contact')
  await ready(page)
  const hint = page.getByRole('button', { name: /there.s more of me/ })
  await expect(hint).toBeVisible({ timeout: 20000 })
  // The whisper sits under the Core and clear of the section content.
  const [cx, cy] = await hint.evaluate((el) => [Number((el as HTMLElement).dataset.cx), Number((el as HTMLElement).dataset.cy)])
  const hb = (await hint.boundingBox())!
  expect(hb.y).toBeGreaterThan(cy)
  // The section fills the screen: the whisper keeps clear of its content (each child of .sec), not of the section box.
  for (const c of await page.locator('.flight section#contact .sec > *').all()) {
    const pb = await c.boundingBox()
    if (pb) expect(hb.x >= pb.x + pb.width || hb.x + hb.width <= pb.x || hb.y >= pb.y + pb.height || hb.y + hb.height <= pb.y).toBe(true)
  }
  await hint.focus()
  await page.keyboard.press('Enter')
  await expect(layer(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(layer(page)).toHaveCount(0)
  await expect(hint).toBeVisible() // stays: it is the keyboard opener on every visit
  // The Core click (spark plus layer).
  await page.mouse.click(cx, cy)
  await expect(layer(page)).toBeVisible()
})
