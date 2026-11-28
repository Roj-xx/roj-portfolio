import { expect, test } from '@playwright/test'
import { textContrast } from './contrast-util'

// At the brightest keyframe of the flat page (Contact, scrolled to the bottom) every visible text run must clear AA
// against the live Core behind it. The flight page has its own check in flight-theme.spec.

for (const theme of ['dark', 'light'] as const) {
  for (const [width, height] of [[1280, 800], [375, 812]]) {
    test(`text over the live Core is >= 4.5:1, ${theme} at ${width}px`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
      await page.setViewportSize({ width, height })
      await page.goto('/?mode=flat')
      await expect(page.locator('[data-testid=core-stage]')).toHaveAttribute('data-core', 'ready', { timeout: 20000 })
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
