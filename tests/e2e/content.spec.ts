import { expect, test } from '@playwright/test'
import { content } from '../../src/content'

test('hero: A story unfolds. visible within 1000ms of domcontentloaded; name is the Origin h1', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('A story unfolds.')).toBeVisible({ timeout: 1000 })
  await expect(page.locator('h1')).toHaveText('Roj')
  await expect(page.getByText('Genroj Louise Laguna').first()).toBeAttached()
})

test('every project name renders as an inspect button', async ({ page }) => {
  await page.goto('/')
  for (const p of content.projects) await expect(page.getByRole('button', { name: p.name })).toHaveCount(1)
})

test('contact links', async ({ page }) => {
  await page.goto('/')
  const c = content.contact
  const contact = page.locator('#contact')
  // The email is a copyable box (no mailto link), then phone (copy) and the profile links.
  await expect(contact.locator('.addr')).toHaveText(c.email)
  await expect(contact.getByRole('button', { name: 'Copy email' })).toHaveCount(1)
  await expect(contact.getByRole('button', { name: /^Copy phone number/ })).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.github}"]`)).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.linkedin}"]`)).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.facebook}"]`)).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.discord}"]`)).toHaveCount(1)
  await expect(contact.locator('a[download]')).toHaveCount(c.resume ? 1 : 0)
})

test('origin shows about, how I build and skills', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(content.about)).toBeVisible()
  await expect(page.getByText(content.howIBuild)).toBeVisible()
  await expect(page.getByText(content.skills[0].group, { exact: true })).toBeVisible()
})

test('Contact is short and still becomes current; /#contact stays Contact', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('nav [aria-current="true"]')).toContainText('Contact')
  const h = await page.evaluate(() => document.getElementById('contact')!.offsetHeight / innerHeight)
  expect(h).toBeLessThan(0.9)
  await page.waitForTimeout(600)
  await expect(page.locator('nav [aria-current="true"]')).toContainText('Contact')
})

test('hydration swap: no position jump, no opacity drop on hero elements', async ({ page }) => {
  await page.addInitScript(() => {
    const sel: Record<string, string> = { title: '#hero [data-hero=title]', kicker: '#hero [data-hero=kicker]', hint: '#hero [data-hero=hint]' }
    const w = window as unknown as { __f: any[] }
    w.__f = []
    const prev: Record<string, { el: Element; off: number; top: number; op: number; styled: boolean }> = {}
    const t0 = performance.now()
    const tick = () => {
      const h = document.querySelector('#hero [data-hero=title]')
      const styled = !!h && parseFloat(getComputedStyle(h).fontSize) > 40
      for (const k in sel) {
        const el = document.querySelector(sel[k])
        if (!el) continue
        const r = el.getBoundingClientRect()
        const cur = { el, off: (el as HTMLElement).offsetTop, top: r.top, op: +getComputedStyle(el).opacity, styled }
        const p = prev[k]
        w.__f.push({ k, swapped: !!p && p.el !== el, off: cur.off, pOff: p?.off, top: cur.top, pTop: p?.top, op: cur.op, pOp: p?.op, styled: cur.styled && !!p?.styled })
        prev[k] = cur
      }
      if (performance.now() - t0 < 2500) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(2800)
  const frames = await page.evaluate(() => (window as any).__f as any[])
  expect(frames.filter((f) => f.swapped).length).toBeGreaterThan(0)
  for (const f of frames.filter((f) => f.pOff !== undefined && f.styled)) {
    if (f.swapped) expect(Math.abs(f.off - f.pOff), `${f.k} layout offset on swap`).toBeLessThanOrEqual(1)
    expect(f.top, `${f.k} must never move down`).toBeLessThanOrEqual(f.pTop + 1)
    expect(f.op, `${f.k} opacity must never drop`).toBeGreaterThanOrEqual(f.pOp - 0.001)
  }
})
