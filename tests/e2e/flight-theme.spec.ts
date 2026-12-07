import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { textContrast } from './contrast-util'

const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const IDS = ['hero', 'origin', 'projects', 'experience', 'honours', 'contact']

test('Daylight at stop 2 keeps the hash, the stop and the canvas; the world flips theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'))
  await page.goto('/#projects')
  await ready(page)
  await expect(page.locator('.flight')).toHaveAttribute('data-flight-theme', 'dark')
  await page.evaluate(() => { (window as unknown as { __c: Element | null }).__c = document.querySelector('.flight canvas') })
  await page.getByRole('button', { name: 'Switch to daylight' }).click()
  await expect(page.locator('.flight')).toHaveAttribute('data-flight-theme', 'light')
  await page.waitForTimeout(1000) // crossfade done
  expect(await page.evaluate(() => location.hash)).toBe('#projects')
  await expect(page.locator('.flight .rail button[aria-current="true"]')).toContainText('Projects')
  expect(await page.evaluate(() => document.querySelector('.flight canvas') === (window as unknown as { __c: Element }).__c)).toBe(true)
  await page.getByRole('button', { name: 'Switch to dark' }).click()
  await expect(page.locator('.flight')).toHaveAttribute('data-flight-theme', 'dark')
  expect(await page.evaluate(() => document.querySelector('.flight canvas') === (window as unknown as { __c: Element }).__c)).toBe(true)
})

/** Fly to stop k and wait until its panel (or the hero) is shown and the HUD log has finished typing. */
async function settle(page: Page, k: number) {
  await page.keyboard.press(String(k))
  if (k === 0) await expect.poll(() => page.evaluate(() => Number(document.getElementById('hero')?.style.opacity)), { timeout: 15000 }).toBe(1)
  else {
    await expect(page.locator('.flight .rail button[aria-current="true"]')).toHaveCount(1, { timeout: 15000 })
    await expect.poll(() => page.locator(`.flight section#${IDS[k]}`).evaluate((el) => getComputedStyle(el).visibility === 'visible' && Number(getComputedStyle(el).opacity) > 0.95), { timeout: 15000 }).toBe(true)
  }
  await expect.poll(() => page.locator('.flight #log span').evaluate((el) => (el as HTMLElement).style.opacity), { timeout: 15000 }).toBe('0')
  await page.waitForTimeout(1500) // panel reveal + camera settle
}

/** Freeze the page clock a moment ahead. Under SwiftShader more than that moment can pass before the call lands: retry on that error. */
async function pause(page: Page) {
  for (let n = 0; ; n++) {
    try { return await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000)) }
    catch (e) { if (n > 2 || !String(e).includes('fast-forward to the past')) throw e }
  }
}

const UI = '.panel, .hud, .toast, .rail, .navlabel, #hero [data-hero]'
const check = async (page: Page, label: string, scope = UI, atLeast = 3) => {
  // Freeze the world (rAF + clocks) so the corner labels sit still between reading their boxes and the screenshot.
  await pause(page)
  const worst = await textContrast(page, { scope, minOpacity: 0.5 })
  await page.clock.resume()
  console.log(`${label} lowest:`, worst.slice(0, 3).map((w) => `${w.ratio.toFixed(2)}/${w.need} "${w.text}"`).join(' | '))
  expect(worst.length, label).toBeGreaterThanOrEqual(atLeast)
  expect(worst.filter((w) => w.ratio < w.need), label).toEqual([])
  return worst
}

for (const theme of ['dark', 'light'] as const) {
  test(`every stop: text >= 4.5:1 over the world and axe clean, ${theme}`, async ({ page }) => {
    test.setTimeout(240000)
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
    await page.clock.install()
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await ready(page)
    await expect(page.locator('.flight')).toHaveAttribute('data-flight-theme', theme)
    await page.evaluate(() => document.fonts.ready)
    await page.addStyleTag({ content: '#cursor{display:none!important}' }) // the pointer ring would sit wherever the test mouse is
    for (const k of [0, 1, 2, 3, 4, 5]) {
      await settle(page, k)
      await check(page, `${theme} stop ${k}`)
      if (k === 0) {
        // The large title has only a faint halo: it must still clear 3:1 against the real backdrop.
        const title = (await check(page, `${theme} hero title`, '#hero [data-hero=title]', 1)).find((w) => w.text.startsWith('Touch'))
        expect(title?.need).toBe(3)
        // All five nav labels are focusable, so all five clear AA in their hero corners.
        await check(page, `${theme} nav labels`, '.navlabel', 10)
        // A focused nav label also clears 4.5:1 in its corner.
        for (const n of [0, 1, 2, 3, 4]) {
          const label = page.locator('.flight .navlabel').nth(n)
          await label.focus()
          await expect.poll(() => label.evaluate((e) => Number((e as HTMLElement).style.opacity)), { timeout: 3000 }).toBeGreaterThan(0.99)
          const runs = await check(page, `${theme} focused nav label ${n}`, '.navlabel:focus', 2)
          expect(runs.every((w) => w.need === 4.5)).toBe(true)
        }
        await page.locator('.flight .navlabel').nth(0).blur()
      }
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${theme} stop ${k}`).toEqual([])
      if (k !== 2) continue
      // The inspect sheet over the docked world.
      await page.locator('.flight [data-card="0"]').click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.waitForTimeout(1500) // dock + sheet-in
      await check(page, `${theme} sheet`, '.sheet')
      const sheetAxe = await new AxeBuilder({ page }).analyze()
      expect(sheetAxe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${theme} sheet`).toEqual([])
      await page.getByRole('button', { name: 'Close' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.waitForTimeout(1500) // undock
    }
    // The shard toast (gold text) over the world.
    await page.evaluate(() => (window as unknown as { __flightTest: { collect(k: number): void } }).__flightTest.collect(3))
    // Two toasts: 'Shard … found', then 'The Core absorbs …' once it lands; measure the second after its rise-in.
    await expect(page.locator('.flight .toast')).toContainText('The Core absorbs', { timeout: 15000 })
    await page.waitForTimeout(700)
    await pause(page) // the toast must not time out mid-measure
    const toast = await textContrast(page, { scope: '.toast' })
    await page.clock.resume()
    console.log(`${theme} toast:`, toast.map((w) => `${w.ratio.toFixed(2)}/${w.need} "${w.text}"`).join(' | '))
    expect(toast.length, 'toast text measured').toBeGreaterThan(0)
    expect(toast.filter((w) => w.ratio < w.need)).toEqual([])
  })
}

type Box = { id: string; l: number; t: number; r: number; b: number }
const hit = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b
const boxes = (page: Page, sel: string): Promise<Box[]> =>
  page.locator(sel).evaluateAll((els) => els
    .filter((e) => { const s = getComputedStyle(e); return s.visibility === 'visible' && Number(s.opacity) > 0.05 && e.getBoundingClientRect().width > 0 })
    .map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.textContent!.trim().slice(0, 20), l: r.left, t: r.top, r: r.right, b: r.bottom } }))

for (const [width, height] of [[390, 844], [360, 640]] as const) {
  test(`portrait ${width}×${height}: the rail is one bottom row clear of nav labels, panels and hero copy`, async ({ page }) => {
    test.setTimeout(180000)
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await ready(page)
    for (const k of [0, 1, 2, 3, 4, 5]) {
      await settle(page, k)
      const [row] = await boxes(page, '.flight .rail')
      expect(row.b, 'pinned to the bottom').toBeGreaterThan(height - 24)
      expect(row.b - row.t, 'one row').toBeLessThan(80)
      expect(row.l).toBeGreaterThanOrEqual(0)
      expect(row.r).toBeLessThanOrEqual(width)
      for (const t of await page.locator('.flight .rail').locator('button, a').all()) {
        const b = (await t.boundingBox())!
        expect(b.width, 'target width').toBeGreaterThanOrEqual(44)
        expect(b.height, 'target height').toBeGreaterThanOrEqual(44)
      }
      const others = [...await boxes(page, '.flight .navlabel'), ...await boxes(page, '.flight .panel'), ...(k === 0 ? await boxes(page, '.flight #hero [data-hero]') : [])]
      expect(others.length).toBeGreaterThan(0)
      for (const o of others) expect(hit(row, o), `stop ${k}: rail row overlaps ${o.id}`).toBe(false)
      const [log] = await boxes(page, '.flight #log')
      expect(log.b, 'the log sits above the rail row').toBeLessThanOrEqual(row.t)
    }
  })
}
