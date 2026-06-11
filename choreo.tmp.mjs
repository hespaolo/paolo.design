import { chromium } from '@playwright/test'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
await page.goto('http://localhost:5173/en/home', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
await page.evaluate(() => document.querySelector('.cookie-banner')?.remove())
const stops = [
  ['hero', 0],
  ['whoami', () => document.getElementById('about-section').offsetTop + 100],
  ['work', () => document.getElementById('websites-section').offsetTop + 200],
  ['contacts', () => document.getElementById('contacts-section').offsetTop - 100],
  ['art', () => document.getElementById('art-section').offsetTop - 60],
]
for (const [name, pos] of stops) {
  await page.evaluate(p => window.scrollTo(0, typeof p === 'number' ? p : 0), 0)
  if (typeof pos === 'function') {
    await page.evaluate(fn => window.scrollTo(0, eval(`(${fn})`)()), pos.toString())
  } else {
    await page.evaluate(p => window.scrollTo(0, p), pos)
  }
  await page.waitForTimeout(1400)
  await page.screenshot({ path: `/tmp/choreo-${name}.png` })
}
console.log('errors:', errors)
await browser.close()
