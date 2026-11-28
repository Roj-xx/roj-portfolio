import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { textContrast } from './contrast-util'

const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const IDS = ['hero', 'origin', 'projects', 'experience', 'contact']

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

const check = async (page: Page, label: string) => {
  // The UI layer: panels, HUD, toast, rail and hero nav labels (the hero title is display copy over the open world).
  // Freeze the world (rAF + clocks) so the orbiting labels sit still between reading their boxes and the screenshot.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
  const worst = await textContrast(page, { scope: '.panel, .hud, .toast, .rail, .navlabel', minOpacity: 0.5 })
  await page.clock.resume()
  console.log(`${label} lowest:`, worst.slice(0, 3).map((w) => `${w.ratio.toFixed(2)} "${w.text}"`).join(' | '))
  expect(worst.length, label).toBeGreaterThan(2)
  expect(worst.filter((w) => w.ratio < 4.5), label).toEqual([])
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
    for (const k of [0, 1, 2, 3, 4]) {
      await settle(page, k)
      await check(page, `${theme} stop ${k}`)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${theme} stop ${k}`).toEqual([])
    }
    // The shard toast (gold text) over the world.
    await page.evaluate(() => (window as unknown as { __flightTest: { collect(k: number): void } }).__flightTest.collect(3))
    await expect(page.locator('.flight .toast')).toBeVisible()
    await page.waitForTimeout(700) // rise-in animation
    await check(page, `${theme} toast`)
  })
}
