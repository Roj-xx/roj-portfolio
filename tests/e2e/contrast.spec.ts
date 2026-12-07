import { expect, test } from '@playwright/test'
import { CHAPTERS } from '../../src/chapters'
import { textContrast } from './contrast-util'

// Each section of the flat page as its chapter key lands on it, then the brightest keyframe (Contact, scrolled to the bottom):
// every visible text run must clear AA against the live Core behind it. The flight page has its own check in flight-theme.spec.

for (const theme of ['dark', 'light'] as const) {
  for (const [width, height] of [[1280, 800], [375, 812]]) {
    test(`text over the live Core is >= 4.5:1 ${width === 1280 ? 'in every section' : 'at the bottom'}, ${theme} at ${width}px`, async ({ page }) => {
      test.setTimeout(120000)
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
      await page.setViewportSize({ width, height })
      await page.goto('/?mode=flat')
      await expect(page.locator('[data-testid=core-stage]')).toHaveAttribute('data-core', 'ready', { timeout: 20000 })
      await page.evaluate(() => document.fonts.ready)
      // Every section once per theme (desktop): the live WebGL Core is slow under SwiftShader and starves the flight project running beside it.
      for (const [n, c] of width === 1280 ? [...CHAPTERS.entries()] : []) {
        await page.keyboard.press(String(n + 1))
        await expect(page.locator('nav [aria-current="true"]')).toContainText(c.title)
        await page.waitForTimeout(2500) // scroll smoothing + keyframe settle
        const runs = await textContrast(page, { scope: '#' + c.id })
        console.log(`${theme} ${width}px ${c.id} lowest:`, runs.slice(0, 2).map((w) => `${w.ratio.toFixed(2)} "${w.text}"`).join(' | '))
        expect(runs.length, c.id).toBeGreaterThan(0)
        expect(runs.filter((w) => w.ratio < 4.5), c.id).toEqual([])
      }
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(2500) // scroll smoothing + keyframe settle
      await page.evaluate(() => document.fonts.ready)
      const worst = await textContrast(page)
      expect(worst.length).toBeGreaterThan(3)
      console.log(`${theme} ${width}px lowest:`, worst.slice(0, 3).map((w) => `${w.ratio.toFixed(2)} "${w.text}"`).join(' | '))
      expect(worst.filter((w) => w.ratio < 4.5)).toEqual([])
    })
  }
}
