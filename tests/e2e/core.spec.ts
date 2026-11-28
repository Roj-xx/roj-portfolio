import { expect, test, type Page } from '@playwright/test'

const stage = (page: Page) => page.locator('[data-testid=core-stage]')
const silhouette = (page: Page) => page.locator('[data-testid=core-silhouette]')

test('without WebGL: shows the silhouette and no canvas', async ({ playwright, baseURL }) => {
  // launchOptions can't be set per describe (it forces a new worker), so launch our own browser.
  const browser = await playwright.chromium.launch({ args: ['--disable-webgl'] })
  const page = await browser.newPage()
  await page.goto(baseURL + '/?mode=flat')
  await expect(silhouette(page)).toBeVisible()
  await page.waitForTimeout(1000) // give a (wrong) lazy scene time to mount
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(silhouette(page)).toBeVisible()
  await browser.close()
})

test('reduced motion: canvas renders a still pose', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?mode=flat')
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
  await page.goto('/?mode=flat')
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  await expect(silhouette(page)).toBeHidden()
  await page.evaluate(() =>
    document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
  )
  await expect(stage(page)).toHaveAttribute('data-core', 'off')
  // Shown at once, not faded in from nothing: read the computed value once, no retrying.
  expect(await silhouette(page).evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
  await expect(silhouette(page)).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('theme toggle re-renders the live scene', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?mode=flat')
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  await page.waitForTimeout(800)
  // A patch of sky with no page content over it: only the canvas paints here.
  const sky = () => page.screenshot({ clip: { x: 1180, y: 90, width: 80, height: 60 } })
  const before = await sky()
  await page.getByRole('button', { name: 'Switch to daylight' }).click()
  await expect.poll(async () => (await sky()).equals(before)).toBe(false)
})

test('the Core steps back while a project popover is open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?mode=flat#projects')
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  const opacity = () => page.locator('.core-live').evaluate((el) => +getComputedStyle(el).opacity)
  expect(await opacity()).toBe(1)
  await page.locator('article button').first().hover()
  await expect(page.locator('[data-inspect-panel]')).toBeVisible()
  await expect.poll(opacity).toBeLessThanOrEqual(0.35)
})

async function egg(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?mode=flat')
  await expect(stage(page)).toHaveAttribute('data-core', 'ready', { timeout: 15000 })
  await expect(page.locator('canvas[data-egg=armed]')).toHaveCount(1) // listener attached
  const c = page.locator('canvas')
  const x = Number(await c.getAttribute('data-core-x'))
  const y = Number(await c.getAttribute('data-core-y'))
  // Dispatched in-page (SwiftShader frames make real clicks slower than the 2 s window), on whatever is really there.
  const click = (n: number, px: number, py: number, sel?: string) =>
    page.evaluate(
      ([n, px, py, sel]) => {
        const el = sel ? document.querySelector(sel)! : document.elementFromPoint(px as number, py as number)!
        for (let i = 0; i < (n as number); i++)
          // Real browsers count rapid clicks up (detail 1,2,3,1,2...), so mimic that across calls.
          el.dispatchEvent(new MouseEvent('click', { clientX: px as number, clientY: py as number, bubbles: true, detail: (((window as any).__n = ((window as any).__n ?? 0) + 1) - 1) % 3 + 1 }))
      },
      [n, px, py, sel ?? ''] as const,
    )
  return { x, y, click, shattered: page.locator('canvas[data-shatter=on]') }
}

test('five quick clicks on the stone shatter it, and it comes back together', async ({ page }) => {
  const { x, y, click, shattered } = await egg(page)
  await click(4, x, y)
  await expect(shattered).toHaveCount(0)
  await click(1, x, y)
  await expect(shattered).toHaveCount(1)
  await expect(shattered).toHaveCount(0, { timeout: 15000 })
})

test('clicks off the stone, or on a link or text over it, do not shatter', async ({ page }) => {
  const { x, y, click, shattered } = await egg(page)
  await click(5, 100, 700) // far from the stone
  await click(5, x, y, 'nav a') // a link, at the stone's coordinates
  await click(5, x, y, 'h1') // text content, at the stone's coordinates
  await page.waitForTimeout(500)
  await expect(shattered).toHaveCount(0)
  await click(5, x, y) // and the stone itself still works afterwards
  await expect(shattered).toHaveCount(1)
})
