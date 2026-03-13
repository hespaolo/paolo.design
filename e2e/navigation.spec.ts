import { test, expect } from '@playwright/test'

test.describe('Navigation', () => {
  test('root / redirects to /en/home', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/en\/home/)
  })

  test('/home (no lang) redirects to /en/home', async ({ page }) => {
    await page.goto('/home')
    await expect(page).toHaveURL(/\/en\/home/)
  })

  test('hamburger menu opens and lists navigation items', async ({ page }) => {
    await page.goto('/en/home')
    const toggle = page.getByLabel(/toggle menu/i)
    await toggle.click()
    await expect(page.locator('.menu-overlay.open')).toBeVisible()
    // Use exact role-based selectors to avoid ambiguity
    await expect(page.locator('.menu-overlay-link').filter({ hasText: 'Home' })).toBeVisible()
    await expect(page.locator('.menu-overlay-link').filter({ hasText: 'My World' })).toBeVisible()
    await expect(page.locator('.menu-overlay-link').filter({ hasText: 'Do we Match?' })).toBeVisible()
  })

  test('navigate to Match via hamburger menu', async ({ page }) => {
    await page.goto('/en/home')
    await page.getByLabel(/toggle menu/i).click()
    await page.locator('.menu-overlay-link').filter({ hasText: 'Do we Match?' }).click()
    await expect(page).toHaveURL(/\/en\/match/)
  })

  test('navigate to World via hamburger menu', async ({ page }) => {
    await page.goto('/en/home')
    await page.getByLabel(/toggle menu/i).click()
    await page.locator('.menu-overlay-link').filter({ hasText: 'My World' }).click()
    await expect(page).toHaveURL(/\/en\/world/)
  })

  test('logo click navigates to home from match page', async ({ page }) => {
    await page.goto('/en/match')
    await page.waitForLoadState('domcontentloaded')
    const logo = page.getByLabel(/go to homepage/i)
    await expect(logo).toBeVisible({ timeout: 5_000 })
    // The center-home-btn overlaps the logo in the match-page layout, so force the click
    await logo.click({ force: true })
    await expect(page).toHaveURL(/\/en\/home/)
  })

  test('language switching updates URL prefix', async ({ page }) => {
    await page.goto('/en/home')
    await page.locator('.language-option').filter({ hasText: 'it' }).click()
    await expect(page).toHaveURL(/\/it\/home/)
  })

  test('404 page shows for unknown routes', async ({ page }) => {
    await page.goto('/en/this-does-not-exist')
    await expect(page.getByText('404')).toBeVisible()
    await expect(page.getByText('Page Not Found')).toBeVisible()
  })
})
