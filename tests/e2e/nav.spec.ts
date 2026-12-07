import { expect, test } from '@playwright/test'
import { content } from '../../src/content'

const current = (page: import('@playwright/test').Page) =>
  page.locator('nav [aria-current="true"]')

test('key 3 scrolls to experience and marks nav', async ({ page }) => {
  await page.goto('/')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await page.keyboard.press('3')
  await expect(current(page)).toContainText('Experience')
  await expect(page).toHaveURL(/#experience$/)
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('experience')!.getBoundingClientRect().top - 64)))
    .toBeLessThan(5)
})

test('loading /#projects lands on Projects', async ({ page }) => {
  await page.goto('/#projects')
  await expect(current(page)).toContainText('Projects')
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('projects')!.getBoundingClientRect().top - 64)))
    .toBeLessThan(5)
})

test('back restores previous chapter after 2 then 5', async ({ page }) => {
  await page.goto('/')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await page.keyboard.press('2')
  await expect(current(page)).toContainText('Projects')
  await page.keyboard.press('5')
  await expect(current(page)).toContainText('Contact')
  await page.goBack()
  await expect(current(page)).toContainText('Projects')
})

test('nav has Projects and Resume links', async ({ page }) => {
  await page.goto('/')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await expect(page.getByRole('link', { name: /Projects/ })).toBeVisible()
  if (content.contact.resume) await expect(page.getByRole('link', { name: 'Resume', exact: true })).toHaveAttribute('href', content.contact.resume)
})

test('nav link click navigates, marks current, moves focus into the chapter', async ({ page }) => {
  await page.goto('/')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await page.getByRole('link', { name: /Experience/ }).click()
  await expect(current(page)).toContainText('Experience')
  await expect(page).toHaveURL(/#experience$/)
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('experience')
})

for (const width of [390, 375, 360, 320]) {
  test(`${width}px: nav fits, every control is a 44x44 target, no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('/')
    await page.locator('html.lenis').waitFor({ state: 'attached' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(await page.evaluate(() => { const n = document.querySelector('nav')!; return n.scrollWidth <= n.clientWidth })).toBe(true)
    await expect(page.getByRole('link', { name: /Projects/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Beyond the office' })).toBeVisible()
    for (const l of await page.locator('nav a:visible, nav button:visible').all()) {
      const box = (await l.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }
    await page.getByRole('link', { name: /Projects/ }).click()
    await expect(current(page)).toContainText('Projects')
  })
}

test('reduced motion: key navigation still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  // The flat page's key handler attaches after mount (no Lenis under reduced motion to wait for): press until it is there.
  await expect(async () => {
    await page.keyboard.press('3')
    await expect(current(page)).toContainText('Experience', { timeout: 500 })
  }).toPass({ timeout: 10000 })
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('experience')!.getBoundingClientRect().top - 64)))
    .toBeLessThan(5)
})
