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

// The draft content has no matching skills and one short role: patch the served module with test data.
const useTestContent = (page: Page) =>
  page.route('**/src/content.ts*', async (route) => {
    const res = await route.fetch()
    await route.fulfill({ response: res, body: (await res.text()) + `
content.skills = [{ group: 'Web', items: ['React', 'Unity'] }];
content.projects.forEach((p, n) => { p.stack = n === 0 || n === 2 ? ['react', 'TypeScript'] : ['Unity']; });
content.experience = [0, 1, 2, 3].map((n) => ({ role: 'Role ' + n, org: 'Org ' + n, dates: '2024', summary: 'A long account of what happened in this role. '.repeat(40) }));
` })
  })

test('inspect: opens at the card, wheel and key 3 do nothing while open, Close restores scroll and focus', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/#projects')
  await ready(page)
  await settled(page, 'projects')
  const card = page.locator('.flight [data-card="0"]')
  const name = (await card.locator('.card-title').textContent())!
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
  const card = page.locator('.flight [data-card="1"]')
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

test('chip React lists its projects and dims the rest; a used-in link flies to Projects and opens it', async ({ page }) => {
  test.setTimeout(90000)
  await useTestContent(page)
  await page.goto('/#origin')
  await ready(page)
  await settled(page, 'origin')
  await page.getByRole('button', { name: 'React', exact: true }).click()
  await expect(page.getByRole('button', { name: 'React', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const used = page.locator('.flight .used button')
  await expect(used).toHaveCount(2)
  await expect(used.nth(0)).toContainText('01')
  await expect(used.nth(1)).toContainText('03')
  const cards = page.locator('.flight [data-card]')
  expect(await cards.evaluateAll((els) => els.map((e) => e.classList.contains('dim')))).toEqual([false, true, false, true, true])
  // AA: dimmed card text stays at full opacity and reads at ≥ 4.5:1 (muted on solid bg).
  expect(await cards.nth(1).evaluate((e) => getComputedStyle(e).opacity)).toBe('1')

  const name = (await page.locator('.flight [data-card="2"] .card-title').textContent())!
  await used.nth(1).click()
  await expect.poll(() => hash(page), { timeout: 15000 }).toBe('#projects')
  await expect(page.getByRole('dialog', { name })).toBeVisible({ timeout: 15000 })
})

test('at stop 3 a role expands its detail, and the panel stays inside a 390×844 screen', async ({ page }) => {
  test.setTimeout(90000)
  await useTestContent(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#experience')
  await ready(page)
  await settled(page, 'experience')
  const role = page.locator('.flight #experience .role').nth(1)
  await role.click()
  await expect(role).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.flight #experience .detail')).toBeVisible()
  await settled(page, 'experience')
  const b = (await panel(page, 'experience').boundingBox())!
  expect(b.y).toBeGreaterThanOrEqual(-4)
  expect(b.y + b.height).toBeLessThanOrEqual(844 + 4)
  expect(b.x).toBeGreaterThanOrEqual(-4)
  expect(b.x + b.width).toBeLessThanOrEqual(390 + 4)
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
