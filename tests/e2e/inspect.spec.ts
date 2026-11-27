import { expect, test, type Page } from '@playwright/test'
import { content } from '../../src/content'

const first = content.projects[0]
const entry = (page: Page) => page.getByRole('button', { name: first.name })
const panel = (page: Page) => page.getByRole('dialog', { name: first.name })

test('desktop: hover opens popover, click outside closes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).hover()
  await expect(panel(page)).toBeVisible()
  await page.mouse.click(5, 400)
  await expect(panel(page)).toBeHidden()
})

test('desktop: popover sits right of its entry and never covers it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).hover()
  await expect(panel(page)).toBeVisible()
  await page.waitForTimeout(300)
  const p = (await panel(page).boundingBox())!
  const art = (await page.locator('article').first().boundingBox())!
  expect(p.x).toBeGreaterThanOrEqual(art.x + art.width + 16)
})

test('desktop: pointer can travel from entry into the popover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).hover()
  await expect(panel(page)).toBeVisible()
  const b = (await panel(page).boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + 20, { steps: 8 })
  await page.waitForTimeout(400)
  await expect(panel(page)).toBeVisible()
})

test('keyboard: Tab opens popover, Esc closes and keeps focus on the entry', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(panel(page)).toBeHidden()
  await page.keyboard.press('Tab')
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(entry(page)).toBeFocused()
  await page.waitForTimeout(300)
  await expect(panel(page)).toBeHidden()
})

test('keyboard: Tabbing entry 1 to entry 2 keeps entry 2 panel open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  const second = content.projects[1]
  await entry(page).focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('dialog', { name: second.name })).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog', { name: second.name })).toBeVisible()
})

test('mobile: tap opens sheet, scroll locked, close button closes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#projects')
  await entry(page).click()
  const d = panel(page)
  await expect(d).toBeVisible()
  await expect(d).toHaveAttribute('aria-modal', 'true')
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden')
  const y = await page.evaluate(() => scrollY)
  await page.mouse.move(200, 100)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => scrollY)).toBe(y)
  await d.getByRole('button', { name: /close/i }).click()
  await expect(d).toBeHidden()
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden')
  await expect(entry(page)).toBeFocused()
})

const long = {
  id: first.id,
  name: 'N'.repeat(120),
  oneLiner: 'x',
  role: 'R'.repeat(60),
  teamSize: 12,
  stack: Array.from({ length: 14 }, (_, i) => `Technology-${i}`),
  timeline: 'T'.repeat(80),
  owned: 'word '.repeat(80),
  outcome: 'O'.repeat(150),
  links: { repo: 'https://example.com/' + 'a'.repeat(180), demo: 'https://example.com/d' },
  images: [],
}
// Swap project 1 for worst-case data by patching the served content module.
const useLongData = (page: Page) =>
  page.route('**/src/content.ts*', async (route) => {
    const res = await route.fetch()
    await route.fulfill({ response: res, body: (await res.text()) + `
content.projects[0] = ${JSON.stringify(long)};
` })
  })

for (const width of [1280, 375]) {
  test(`long data stays inside the viewport at ${width}`, async ({ page }) => {
    await useLongData(page)
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/#projects')
    const btn = page.getByRole('button', { name: long.name })
    if (width >= 768) await btn.hover()
    else await btn.click()
    const d = page.getByRole('dialog')
    await expect(d).toBeVisible()
    await page.waitForTimeout(500)
    const b = (await d.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.y).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width).toBeLessThanOrEqual(width)
    expect(b.y + b.height).toBeLessThanOrEqual(800)
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
}

test('mobile: an overflowing sheet scrolls with the wheel while the page stays put', async ({ page }) => {
  await useLongData(page)
  await page.setViewportSize({ width: 375, height: 500 })
  await page.goto('/#projects')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await page.getByRole('button', { name: long.name }).click()
  const d = page.getByRole('dialog')
  await expect(d).toBeVisible()
  await page.waitForTimeout(500)
  expect(await d.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  const y = await page.evaluate(() => scrollY)
  const b = (await d.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => d.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => scrollY)).toBe(y)
})

test('desktop: an overflowing popover scrolls with the wheel', async ({ page }) => {
  await useLongData(page)
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/#projects')
  await page.locator('html.lenis').waitFor({ state: 'attached' })
  await page.getByRole('button', { name: long.name }).hover()
  const d = page.getByRole('dialog')
  await expect(d).toBeVisible()
  await page.waitForTimeout(400)
  expect(await d.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  const b = (await d.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 })
  await page.mouse.wheel(0, 200)
  await expect.poll(() => d.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(d).toBeVisible()
})

test('desktop: a pinned popover closes when its entry scrolls out of view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).click()
  await expect(panel(page)).toBeVisible()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(panel(page)).toBeHidden()
})

test('desktop: a chapter key closes an open popover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await entry(page).click()
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('3')
  await expect(panel(page)).toBeHidden()
})

test('mobile: chapter keys do nothing while the sheet is open', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#projects')
  await entry(page).click()
  await expect(panel(page)).toBeVisible()
  const hash = await page.evaluate(() => location.hash)
  await page.keyboard.press('3')
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => location.hash)).toBe(hash)
  await expect(panel(page)).toBeVisible()
})
