// Renders public/og.png (1200x630) from a local HTML template with Playwright. Run: npx tsx scripts/og-image.mjs
import { chromium } from '@playwright/test'
import { content } from '../src/content.ts'
import { sigilCrossD, sigilLettersD } from '../src/flight/sigilData.ts'

const html = `<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:linear-gradient(#1d1812,#14110e 50%,#1a140f);color:#efe7da;font-family:Georgia,serif;position:relative;overflow:hidden}
  .t{position:absolute;left:80px;top:150px;width:620px}
  h1{font-size:176px;line-height:1;font-weight:400}
  .n{margin-top:24px;font:28px/1 'Courier New',monospace;color:#b3a793;letter-spacing:.04em}
  .h{margin-top:40px;font-size:38px;line-height:1.25}
  svg{position:absolute;right:90px;top:110px}
</style>
<div class="t"><h1>${content.name}</h1><p class="n">${content.fullName}</p><p class="h">${content.headline}</p></div>
<svg width="400" height="400" viewBox="-2.2 -2.2 4.4 4.4" fill="none" stroke="#d9772b" stroke-width=".06" stroke-linejoin="round" stroke-linecap="round">
  <path d="${sigilCrossD()}" fill="#d9772b" fill-opacity=".1"/>
  <path d="${sigilLettersD()}" stroke-width=".12"/>
</svg>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.screenshot({ path: 'public/og.png' })
await browser.close()
