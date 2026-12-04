// Renders public/og.png (1200x630) from a local HTML template with Playwright. Run: npx tsx scripts/og-image.mjs
import { chromium } from '@playwright/test'
import { content } from '../src/content.ts'

const html = `<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:linear-gradient(#1d1812,#14110e 50%,#1a140f);color:#efe7da;font-family:Georgia,serif;position:relative;overflow:hidden}
  .t{position:absolute;left:80px;top:150px;width:620px}
  h1{font-size:176px;line-height:1;font-weight:400}
  .n{margin-top:24px;font:28px/1 'Courier New',monospace;color:#a9a2c0;letter-spacing:.04em}
  .h{margin-top:40px;font-size:38px;line-height:1.25}
  svg{position:absolute;right:90px;top:110px}
</style>
<div class="t"><h1>${content.name}</h1><p class="n">${content.fullName}</p><p class="h">${content.headline}</p></div>
<svg width="400" height="410" viewBox="0 0 32 32" fill="none" stroke="#d9772b" stroke-width=".5" stroke-linejoin="round">
  <path d="M16 3.5 24.5 10.5 22 25.5 16 29 10 25.5 7.5 10.5Z" fill="#d9772b" fill-opacity=".1"/>
  <path d="M7.5 10.5H24.5M16 3.5 12.5 10.5 16 29 19.5 10.5Z" stroke-width=".35"/>
</svg>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.screenshot({ path: 'public/og.png' })
await browser.close()
