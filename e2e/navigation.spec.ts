import { test, expect } from '@playwright/test'

const MOBILE_VIEWPORT = { width: 375, height: 667 }
const DESKTOP_VIEWPORT = { width: 1280, height: 720 }

test.describe('Navigation', () => {
  test('root / redirects to /en/home', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/en\/home/)
  })

  test('/home (no lang) redirects to /en/home', async ({ page }) => {
    await page.goto('/home')
    await expect(page).toHaveURL(/\/en\/home/)
  })

  test('404 page shows for unknown routes', async ({ page }) => {
    await page.goto('/en/this-does-not-exist')
    // Headings, not bare text: Seo renders an sr-only aria-live region carrying
    // the document title ("Page Not Found | paolo.design"), which a substring
    // getByText also matches once the announcer has been populated.
    await expect(page.getByRole('heading', { name: '404' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible()
  })

  test.describe('mobile viewport', () => {
    test.use({ viewport: MOBILE_VIEWPORT })

    test('hamburger menu opens and lists all navigation items', async ({ page }) => {
      await page.goto('/en/home')
      const toggle = page.getByLabel(/toggle menu/i)
      await expect(toggle).toBeVisible()
      await toggle.click()
      await expect(page.locator('.menu-overlay.open')).toBeVisible()
      await expect(page.locator('.menu-overlay-link').filter({ hasText: 'Home' })).toBeVisible()
      await expect(page.locator('.menu-overlay-link').filter({ hasText: 'About' })).toBeVisible()
      await expect(
        page.locator('.menu-overlay-link').filter({ hasText: 'Selected Work' }),
      ).toBeVisible()
      await expect(page.locator('.menu-overlay-link').filter({ hasText: 'Contact' })).toBeVisible()
      await expect(page.locator('.menu-overlay-link').filter({ hasText: 'Services' })).toBeVisible()
      await expect(
        page.locator('.menu-overlay-link').filter({ hasText: 'Discover my art' }),
      ).toBeVisible()
      await expect(
        page.locator('.menu-overlay-link').filter({ hasText: 'Do We Match?' }),
      ).toBeVisible()
    })

    test('hamburger toggle has aria-expanded when open', async ({ page }) => {
      await page.goto('/en/home')
      const toggle = page.getByLabel(/toggle menu/i)
      await expect(toggle).toHaveAttribute('aria-expanded', 'false')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    })

    test('navigate to Home via hamburger menu (stays on home)', async ({ page }) => {
      await page.goto('/en/home')
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'Home' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('.menu-overlay.open')).not.toBeVisible()
    })

    test('navigate to Match via hamburger menu', async ({ page }) => {
      await page.goto('/en/home')
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'Do We Match?' }).click()
      await expect(page).toHaveURL(/\/en\/match/)
    })

    test('navigate to World via hamburger menu', async ({ page }) => {
      await page.goto('/en/home')
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'Discover my art' }).click()
      await expect(page).toHaveURL(/\/en\/world/)
    })

    test('clicking About on home scrolls to about section', async ({ page }) => {
      await page.goto('/en/home')
      // Stay at top so navbar stays visible (hide-on-scroll would hide it if we scrolled down)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'About' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#about-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking Selected Work on home scrolls to websites section', async ({ page }) => {
      await page.goto('/en/home')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'Selected Work' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#websites-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking Contact on home scrolls to contacts section', async ({ page }) => {
      await page.goto('/en/home')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'Contact' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#contacts-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking About from World navigates to home and scrolls to about', async ({ page }) => {
      await page.goto('/en/world')
      await page.getByLabel(/toggle menu/i).click()
      await page.locator('.menu-overlay-link').filter({ hasText: 'About' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#about-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('logo click navigates to home from match page', async ({ page }) => {
      await page.goto('/en/match')
      await page.waitForLoadState('domcontentloaded')
      const logo = page.getByLabel(/go to homepage/i)
      await expect(logo).toBeVisible({ timeout: 5_000 })
      // /match is a lazy route: the logo paints before React has attached its
      // onClick, and `force: true` skips the actionability checks that would
      // otherwise wait for it — so under parallel load the first click can land
      // on a not-yet-interactive element and simply be lost. Retry until the
      // navigation actually happens.
      await expect(async () => {
        await logo.click({ force: true })
        await expect(page).toHaveURL(/\/en\/home/, { timeout: 2_000 })
      }).toPass({ timeout: 15_000 })
    })

    test('language switching updates URL prefix (mobile)', async ({ page }) => {
      await page.goto('/en/home')
      await page.locator('.language-option').filter({ hasText: 'it' }).click()
      await expect(page).toHaveURL(/\/it\/home/)
    })
  })

  test.describe('desktop viewport', () => {
    test.use({ viewport: DESKTOP_VIEWPORT })

    test('desktop nav links are visible and hamburger is hidden', async ({ page }) => {
      await page.goto('/en/home')
      await expect(page.locator('.desktop-nav-links')).toBeVisible()
      await expect(page.locator('.desktop-nav-link').filter({ hasText: 'Home' })).toBeVisible()
      await expect(page.locator('.desktop-nav-link').filter({ hasText: 'About' })).toBeVisible()
      await expect(
        page.locator('.desktop-nav-link').filter({ hasText: 'Selected Work' }),
      ).toBeVisible()
      await expect(page.locator('.desktop-nav-link').filter({ hasText: 'Contact' })).toBeVisible()
      await expect(page.locator('.desktop-nav-link').filter({ hasText: 'Services' })).toBeVisible()
      await expect(
        page.locator('.desktop-nav-link').filter({ hasText: 'Discover my art' }),
      ).toBeVisible()
      await expect(
        page.locator('.desktop-nav-link').filter({ hasText: 'Do We Match?' }),
      ).toBeVisible()
      await expect(page.getByLabel(/toggle menu/i)).toBeHidden()
    })

    test('Services navigates to /en/services', async ({ page }) => {
      await page.goto('/en/home')
      await page.locator('.desktop-nav-link').filter({ hasText: 'Services' }).click()
      await expect(page).toHaveURL(/\/en\/services/)
      await expect(page.locator('.services-card')).toHaveCount(3)
    })

    test('/services without a lang prefix redirects to /en/services', async ({ page }) => {
      await page.goto('/services')
      await expect(page).toHaveURL(/\/en\/services/)
    })

    // The Italian labels are the longest of the three languages; the desktop bar
    // is nowrap with no flex-wrap, so an overflow here pushes the language
    // selector off-screen rather than wrapping.
    test('desktop nav does not overflow at 1024 in any language', async ({ page }) => {
      for (const lang of ['en', 'it', 'dk']) {
        await page.goto(`/${lang}/home`)
        await expect(page.locator('.desktop-nav-links')).toBeVisible()
        const overflow = await page.evaluate(() => {
          const el = document.querySelector('.navbar-container') as HTMLElement | null
          return el ? el.scrollWidth - el.clientWidth : 0
        })
        expect(overflow, `navbar overflows in ${lang}`).toBeLessThanOrEqual(0)
      }
    })

    test('navigate to Home via desktop nav link', async ({ page }) => {
      await page.goto('/en/match')
      await page.locator('.desktop-nav-link').filter({ hasText: 'Home' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
    })

    test('navigate to Match via desktop nav link', async ({ page }) => {
      await page.goto('/en/home')
      await page.locator('.desktop-nav-link').filter({ hasText: 'Do We Match?' }).click()
      await expect(page).toHaveURL(/\/en\/match/)
    })

    test('navigate to World via desktop nav link', async ({ page }) => {
      await page.goto('/en/home')
      await page.locator('.desktop-nav-link').filter({ hasText: 'Discover my art' }).click()
      await expect(page).toHaveURL(/\/en\/world/)
    })

    test('clicking About on home scrolls to about section (desktop)', async ({ page }) => {
      await page.goto('/en/home')
      // Stay at top so navbar stays visible (hide-on-scroll would hide it if we scrolled down)
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.locator('.desktop-nav-link').filter({ hasText: 'About' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#about-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking Selected Work on home scrolls to websites section (desktop)', async ({
      page,
    }) => {
      await page.goto('/en/home')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.locator('.desktop-nav-link').filter({ hasText: 'Selected Work' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#websites-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking Contact on home scrolls to contacts section (desktop)', async ({ page }) => {
      await page.goto('/en/home')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.locator('.desktop-nav-link').filter({ hasText: 'Contact' }).click()
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#contacts-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('clicking About from World navigates to home and scrolls to about (desktop)', async ({
      page,
    }) => {
      await page.goto('/en/world', { waitUntil: 'domcontentloaded' })
      const aboutLink = page.locator('.desktop-nav-link').filter({ hasText: 'About' })
      await expect(aboutLink).toBeVisible({ timeout: 15_000 })
      await aboutLink.click({ force: true })
      await expect(page).toHaveURL(/\/en\/home/)
      await expect(page.locator('#about-section')).toBeInViewport({ timeout: 5_000 })
    })

    test('logo click navigates to home from match page (desktop)', async ({ page }) => {
      await page.goto('/en/match')
      await page.waitForLoadState('domcontentloaded')
      const logo = page.getByLabel(/go to homepage/i)
      await expect(logo).toBeVisible({ timeout: 5_000 })
      // /match is a lazy route: the logo paints before React has attached its
      // onClick, and `force: true` skips the actionability checks that would
      // otherwise wait for it — so under parallel load the first click can land
      // on a not-yet-interactive element and simply be lost. Retry until the
      // navigation actually happens.
      await expect(async () => {
        await logo.click({ force: true })
        await expect(page).toHaveURL(/\/en\/home/, { timeout: 2_000 })
      }).toPass({ timeout: 15_000 })
    })

    test('language switching updates URL prefix (desktop)', async ({ page }) => {
      await page.goto('/en/home')
      await page.locator('.language-option').filter({ hasText: 'it' }).click()
      await expect(page).toHaveURL(/\/it\/home/)
    })

    test('active desktop link has aria-current on current page', async ({ page }) => {
      await page.goto('/en/match')
      const matchLink = page.locator('.desktop-nav-link').filter({ hasText: 'Do We Match?' })
      await expect(matchLink).toHaveAttribute('aria-current', 'page')
      await page.goto('/en/world')
      const worldLink = page.locator('.desktop-nav-link').filter({ hasText: 'Discover my art' })
      await expect(worldLink).toHaveAttribute('aria-current', 'page')
    })
  })
})
