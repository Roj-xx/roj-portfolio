import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { content } from '../../src/content'

// Runs on the non-WebGL project (silhouette backdrop): axe can't judge text over WebGL. That is covered by contrast.spec.
for (const theme of ['dark', 'light'] as const) {
  for (const width of [1280, 375]) {
    test(`axe: no violations, ${theme} theme at ${width}px`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await page.waitForTimeout(1000) // hero entrance animations settle
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
    })
  }
}

const name = content.projects[0].name

test('axe: no violations with the desktop popover open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#projects')
  await page.getByRole('button', { name }).hover()
  await expect(page.getByRole('dialog', { name })).toBeVisible()
  await page.waitForTimeout(500)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})

test('axe: no violations with the mobile sheet open', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#projects')
  await page.getByRole('button', { name }).click()
  await expect(page.getByRole('dialog', { name })).toBeVisible()
  await page.waitForTimeout(500)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})
