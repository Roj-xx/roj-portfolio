import { expect, test, type Page } from '@playwright/test'
import { content } from '../../src/content'

// Project `flight`: WebGL on (SwiftShader in headless), so timeouts are generous and we poll, never sleep.
const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const panel = (page: Page, id: string) => page.locator(`.flight section#${id}`)
const hash = (page: Page) => page.evaluate(() => location.hash)

/** Wait until the projector shows the panel and its box has stopped moving (the camera damps in). */
async function settled(page: Page, id: string) {
  let last = ''
  await expect
    .poll(async () => {
      const now = await panel(page, id).evaluate((el) => {
        const s = getComputedStyle(el), r = el.getBoundingClientRect()
        return s.visibility === 'visible' && Number(s.opacity) > 0.9 ? [r.left, r.top, r.width].map(Math.round).join() : 'hidden'
      })
      const same = now === last && now !== 'hidden'
      last = now
      return same
    }, { timeout: 20000, intervals: [400] })
    .toBe(true)
}

test('inspect: opens at the card, wheel and key 3 do nothing while open, Close restores scroll and focus', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#projects')
  await ready(page)
  await settled(page, 'projects')
  const card = page.locator('.flight [data-card="0"]')
  const name = content.projects[0].name
  await card.click()
  const dialog = page.getByRole('dialog', { name })
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused({ timeout: 5000 })
  await expect(page.locator('.flight .behind')).toHaveAttribute('inert', '')

  // Review Focus 3: nothing moves while the sheet is open.
  const y = await page.evaluate(() => scrollY)
  await page.mouse.move(8, 450) // over the backdrop, outside the sheet
  await page.mouse.wheel(0, 1500)
  await page.keyboard.press('3')
  await page.waitForTimeout(1500) // a negative check: give a flight time to start
  expect(await hash(page)).toBe('#projects')
  expect(await page.evaluate(() => scrollY)).toBe(y)
  await expect(dialog).toBeVisible()

  await page.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(card).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  await page.mouse.wheel(0, 1500)
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10000 }).toBeGreaterThan(y)
})

test('Esc and the backdrop close the sheet; no history entry', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#projects')
  await ready(page)
  await settled(page, 'projects')
  const len = await page.evaluate(() => history.length)
  const card = page.locator('.flight [data-card="0"]')
  await card.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await settled(page, 'projects')
  await card.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.mouse.click(8, 450)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => history.length)).toBe(len)
})

test('Projects: scrolling steps through the slides, bars jump, Details opens the sheet', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#projects')
  await ready(page)
  await settled(page, 'projects')
  const sec = panel(page, 'projects')
  const bar = (n: number) => sec.locator('button[aria-label^="Project "]').nth(n)
  const on = () => sec.locator('.slide').evaluateAll((els) => els.findIndex((e) => e.classList.contains('on')))
  await expect(bar(0)).toHaveAttribute('aria-current', 'true')
  expect(await on()).toBe(0)
  // The wheel moves on through the hold: the next slide and its bar light up.
  await page.mouse.move(700, 450)
  await expect.poll(async () => { await page.mouse.wheel(0, 120); return on() }, { timeout: 20000, intervals: [400] }).toBeGreaterThan(0)
  await expect.poll(on, { timeout: 5000 }).toBe(1) // never skips a slide on the way
  await expect(bar(1)).toHaveAttribute('aria-current', 'true')
  // A bar jumps to its slide; the arrows step one either way.
  await bar(3).click()
  await expect.poll(on, { timeout: 10000 }).toBe(3)
  await expect(bar(3)).toHaveAttribute('aria-current', 'true')
  await sec.getByRole('button', { name: 'Previous project' }).click()
  await expect.poll(on, { timeout: 10000 }).toBe(2)
  // Tab into a later slide scrolls there.
  await sec.locator('[data-card="4"]').focus()
  await expect.poll(on, { timeout: 10000 }).toBe(4)
  await expect(page.locator('.flight [data-card="4"]')).toBeInViewport()
  // Details opens the inspect sheet for the slide on show.
  await sec.locator('[data-card="4"]').click()
  await expect(page.getByRole('dialog', { name: content.projects[4].name })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await hash(page)).toBe('#projects')
})

test('Experience: scrolling lights the next role and changes the year', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#experience')
  await ready(page)
  await settled(page, 'experience')
  const sec = panel(page, 'experience')
  const work = content.experience.filter((e) => e.kind === 'work')
  const yearOf = (n: number) => work[n].dates.match(/\d{4}/)![0]
  const lit = () => sec.locator('.role').evaluateAll((els) => els.findIndex((e) => e.classList.contains('on')))
  await expect(sec.getByRole('button', { name: /^Work/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await lit()).toBe(0)
  await expect(sec.locator('.year')).toHaveText(yearOf(0))
  await page.mouse.move(700, 450)
  await expect.poll(async () => { await page.mouse.wheel(0, 120); return lit() }, { timeout: 20000, intervals: [400] }).toBeGreaterThan(0)
  await expect.poll(lit, { timeout: 5000 }).toBe(1)
  await expect(sec.locator('.year')).toHaveText(yearOf(1))
  await expect(sec.locator('.now')).toContainText(work[1].role)
  expect(await hash(page)).toBe('#experience')
})

test('Resume keeps its real href and download', async ({ page }) => {
  test.skip(!content.contact.resume, 'no public resume yet')
  await page.goto('/#contact')
  await ready(page)
  const resume = page.locator('.flight #contact a', { hasText: 'Resume' })
  await expect(resume).toHaveAttribute('href', content.contact.resume)
  await expect(resume).toHaveAttribute('download', '')
})

test('hero: nav labels are aria-hidden once the hero fades', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/#origin')
  await ready(page)
  await expect
    .poll(() => page.locator('.flight .navlabel').evaluateAll((els) => els.every((e) => e.getAttribute('aria-hidden') === 'true' && (e as HTMLElement).tabIndex === -1)), { timeout: 15000 })
    .toBe(true)
})

test('shards: the dev hook fills all four diamonds and the Core becomes whole', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#origin')
  await ready(page)
  await expect.poll(() => page.evaluate(() => typeof (window as unknown as { __flightTest?: unknown }).__flightTest), { timeout: 15000 }).toBe('object')
  await page.evaluate(() => [0, 1, 2, 3].forEach((k) => (window as unknown as { __flightTest: { collect(k: number): void } }).__flightTest.collect(k)))
  await expect(page.locator('.flight #relics i.got')).toHaveCount(4)
  await expect(page.locator('.flight #relics')).toContainText('The Core is whole', { timeout: 20000 })
})
