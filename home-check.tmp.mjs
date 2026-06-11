import { chromium } from '@playwright/test'
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
await page.goto('http://localhost:5173/en/home', { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
// scroll to projects section
await page.evaluate(() => document.getElementById('websites-section').scrollIntoView())
await page.waitForTimeout(1200)
await page.screenshot({ path: '/tmp/sec-projects-websites.png' })
// switch view via segmented control
await page.click('[data-view="other"]')
await page.waitForTimeout(900)
await page.screenshot({ path: '/tmp/sec-projects-other.png' })
// contacts
await page.evaluate(() => document.getElementById('contacts-section').scrollIntoView())
await page.waitForTimeout(1200)
await page.screenshot({ path: '/tmp/sec-contacts.png' })
// copy interaction
await page.click('.contacts-copy')
await page.waitForTimeout(400)
const copiedText = await page.textContent('.contacts-copy')
// art section
await page.evaluate(() => document.getElementById('art-section').scrollIntoView())
await page.waitForTimeout(1200)
await page.screenshot({ path: '/tmp/sec-art.png' })
console.log('copy feedback:', JSON.stringify(copiedText?.trim()))
console.log('navbar labels:', await page.$$eval('.desktop-nav-link', els => els.map(e => e.textContent?.trim())))
console.log('errors:', errors)
await browser.close()
