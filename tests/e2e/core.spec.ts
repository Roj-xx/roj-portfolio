import { expect, test, type Page } from '@playwright/test'

const stage = (page: Page) => page.locator('[data-testid=core-stage]')
const silhouette = (page: Page) => page.locator('[data-testid=core-silhouette]')

test('without WebGL: shows the silhouette and no canvas', async ({ playwright, baseURL }) => {
  // launchOptions can't be set per describe (it forces a new worker), so launch our own browser.
  const browser = await playwright.chromium.launch({ args: ['--disable-webgl'] })
  const page = await browser.newPage()
  await page.goto(baseURL + '/')
  await expect(silhouette(page)).toBeVisible()
  await page.waitForTimeout(1000) // give a (wrong) lazy scene time to mount
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(silhouette(page)).toBeVisible()
  await browser.close()
})

test('reduced motion: canvas renders a still pose', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 15000 })
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(800) // silhouette fade
  const a = await page.screenshot()
  await page.waitForTimeout(500)
  const b = await page.screenshot()
  expect(a.equals(b)).toBe(true)
})

test('context loss falls back to the silhouette', async ({ page }) => {
  await page.goto('/')
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  await expect(silhouette(page)).toBeHidden()
  await page.evaluate(() =>
    document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
  )
  await expect(silhouette(page)).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})
