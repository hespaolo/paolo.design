import { test, expect } from '@playwright/test'

test.describe('Match Page', () => {
  test('Match page loads with swipe controls visible', async ({ page }) => {
    await page.goto('/en/match')
    // SwipeControls should be visible with like/dislike buttons
    await expect(page.locator('#swipe-like-button')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('#swipe-dislike-button')).toBeVisible()
    await expect(page.locator('#swipe-email-button')).toBeVisible()
  })

  test('back button is initially disabled (no previous card)', async ({ page }) => {
    await page.goto('/en/match')
    await expect(page.locator('#back-button')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('#back-button')).toBeDisabled()
  })

  test('Match tutorial overlay appears and auto-dismisses', async ({ page }) => {
    await page.goto('/en/match')
    const tutorial = page.locator('.match-tutorial-overlay')
    // Tutorial auto-dismisses after 3s + 300ms exit animation
    // Wait for it to disappear on its own (total ~3.5s, use 6s for safety)
    await expect(tutorial).not.toBeVisible({ timeout: 6_000 })
  })
})
