import { test, expect } from '@playwright/test'

test.describe('Contemporary Page', () => {
  test('page loads with Three.js hero canvas', async ({ page }) => {
    await page.goto('/en/contemporary')
    const canvas = page.locator('canvas')
    await expect(canvas.first()).toBeVisible({ timeout: 10_000 })
  })

  test('"Do We Match?" button navigates to match with standalone', async ({ page }) => {
    await page.goto('/en/contemporary')
    // The HomeBottomBar has a "Do We Match?" LangLink
    const matchBtn = page.getByRole('link', { name: /do we match/i })
    await expect(matchBtn).toBeVisible({ timeout: 10_000 })
    await matchBtn.click()
    await expect(page).toHaveURL(/\/en\/match\?standalone=true/)
  })

  test('"Queer?" button navigates to queer page', async ({ page }) => {
    await page.goto('/en/contemporary')
    const queerBtn = page.getByRole('link', { name: /queer/i })
    await expect(queerBtn).toBeVisible({ timeout: 10_000 })
    await queerBtn.click()
    await expect(page).toHaveURL(/\/en\/queer/)
  })
})
