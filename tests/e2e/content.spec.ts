import { expect, test } from '@playwright/test'
import { content } from '../../src/content'

test('hero: h1 is Roj, full name visible, within 1000ms of domcontentloaded', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toHaveText('Roj', { timeout: 1000 })
  await expect(page.locator('h1')).toBeVisible({ timeout: 1000 })
  await expect(page.getByText('Genroj Louise Laguna').first()).toBeVisible()
})

test('every project name renders as an inspect button', async ({ page }) => {
  await page.goto('/')
  for (const p of content.projects) await expect(page.getByRole('button', { name: p.name })).toHaveCount(1)
})

test('contact links', async ({ page }) => {
  await page.goto('/')
  const c = content.contact
  const contact = page.locator('#contact')
  await expect(contact.locator(`a[href="mailto:${c.email}"]`)).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.github}"]`)).toHaveCount(1)
  await expect(contact.locator(`a[href="${c.linkedin}"]`)).toHaveCount(1)
  await expect(contact.locator('a[href="/resume.pdf"][download]')).toHaveCount(1)
})

test('origin shows about, how I build and skills', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(content.about)).toBeVisible()
  await expect(page.getByText(content.howIBuild)).toBeVisible()
  await expect(page.getByText(content.skills[0].group)).toBeVisible()
})

test('Contact is short and still becomes current; /#contact stays Contact', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('nav [aria-current="true"]')).toContainText('Contact')
  const h = await page.evaluate(() => document.getElementById('contact')!.offsetHeight / innerHeight)
  expect(h).toBeLessThan(0.9)
  await page.waitForTimeout(600)
  await expect(page.locator('nav [aria-current="true"]')).toContainText('Contact')
})
