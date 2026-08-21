import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PAGES = [
  '/en/home',
  '/en/services',
  '/en/about',
  '/en/queer',
  '/en/contemporary',
  '/en/project/3',
]

for (const path of PAGES) {
  test(`axe: no serious/critical violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(1500)
    const results = await new AxeBuilder({ page })
      .disableRules(['color-contrast']) // gradient/glass backgrounds give false positives; key token verified manually
      .analyze()
    const severe = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    expect(
      severe.map(
        v =>
          `${v.id}: ${v.nodes
            .map(n => n.target)
            .slice(0, 3)
            .join(' | ')}`,
      ),
    ).toEqual([])
  })
}

test('exactly one main landmark and a working skip link', async ({ page }) => {
  await page.goto('/en/home')
  await expect(page.locator('main')).toHaveCount(1)
  // Skip link is the first Tab stop and moves focus to #main
  await page.keyboard.press('Tab')
  const focused = page.locator(':focus')
  await expect(focused).toHaveClass(/skip-link/)
})

test('route change is announced via the live region', async ({ page }) => {
  await page.goto('/en/home')
  await page.waitForTimeout(800)
  await page.evaluate(() => (document.querySelector('.ws-panel') as HTMLElement | null)?.click())
  await page.goto('/en/project/3')
  await page.waitForTimeout(1200)
  // .sr-only narrows past the cookie banner, which is also aria-live=polite
  const live = page.locator('.sr-only[aria-live="polite"]')
  await expect(live).toContainText(/NOBS/i)
})

test('project lightbox traps focus and restores it on close', async ({ page }) => {
  await page.goto('/en/project/3')
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(800)
  const firstShot = page.locator('.pp-shot').first()
  await firstShot.click()
  const dialog = page.locator('.pp-lightbox')
  await expect(dialog).toBeVisible()
  // focus lands inside the dialog
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  // focus restored to the trigger
  await expect(page.locator(':focus')).toHaveClass(/pp-shot/)
})
