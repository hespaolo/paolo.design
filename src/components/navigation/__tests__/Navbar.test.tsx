import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import Navbar from '../Navbar'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { I18nProvider } from '../../../i18n'
import { ExpansionProvider } from '../../../contexts/ExpansionContext'

function LocationDisplay() {
  const loc = useLocation()
  return (
    <div data-testid="location-display">
      {loc.pathname}
      {loc.search}
    </div>
  )
}

function renderNavbarWithLocation(initialPath: string, lang: 'en' | 'it' | 'dk' = 'en') {
  return render(
    <I18nProvider defaultLang={lang}>
      <ExpansionProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Navbar />
          <LocationDisplay />
        </MemoryRouter>
      </ExpansionProvider>
    </I18nProvider>,
  )
}

describe('Navbar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the menu toggle button', () => {
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByLabelText(/toggle menu/i)).toBeInTheDocument()
  })

  it('renders language selector buttons for all three languages', () => {
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByText('en')).toBeInTheDocument()
    expect(screen.getByText('dk')).toBeInTheDocument()
    expect(screen.getByText('it')).toBeInTheDocument()
  })

  it('toggles menu open on hamburger click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    const toggle = screen.getByLabelText(/toggle menu/i)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes menu on second hamburger click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    const toggle = screen.getByLabelText(/toggle menu/i)
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('renders menu items when overlay is open', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    await user.click(screen.getByLabelText(/toggle menu/i))

    const overlay = screen.getByRole('dialog')
    expect(within(overlay).getByText('Home')).toBeInTheDocument()
    expect(within(overlay).getByText('About')).toBeInTheDocument()
    expect(within(overlay).getByText('Selected Work')).toBeInTheDocument()
    expect(within(overlay).getByText('Contact')).toBeInTheDocument()
    expect(within(overlay).getByText('Services')).toBeInTheDocument()
    expect(within(overlay).getByText('Discover my art')).toBeInTheDocument()
    expect(within(overlay).getByText('Do We Match?')).toBeInTheDocument()
    expect(within(overlay).getAllByRole('link')).toHaveLength(7)
  })

  it('parks focus on the dialog itself, not on the first menu entry', async () => {
    // A scripted focus() on a menu button makes Safari paint its focus ring,
    // which showed up as a stray rectangle around "Home" after a tap.
    const user = userEvent.setup()
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    await user.click(screen.getByLabelText(/toggle menu/i))

    const overlay = screen.getByRole('dialog')
    expect(overlay).toHaveAttribute('tabindex', '-1')
    await vi.waitFor(() => expect(overlay).toHaveFocus())
    expect(within(overlay).getByText('Home')).not.toHaveFocus()
  })

  it('closes menu when a menu item is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    const toggle = screen.getByLabelText(/toggle menu/i)
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const overlay = screen.getByRole('dialog')
    await user.click(within(overlay).getByText('Home'))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('renders the center home button (mobile)', () => {
    renderWithProviders(<Navbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByRole('button', { name: 'Go to home' })).toBeInTheDocument()
  })

  it('marks the active language option', () => {
    renderWithProviders(<Navbar />, {
      lang: 'en',
      routerProps: { initialEntries: ['/en/home'] },
    })
    const enLink = screen.getByText('en').closest('a')
    expect(enLink?.className).toContain('active')
  })

  // The language options are links to the same page in each language, so a
  // crawler can follow them; hreflang says dk is Danish ("da"). The href is the
  // clean URL: the prerender loads pages with ?prerender=1, and a query taken
  // from the location would be baked into the static HTML.
  it('points each language option at the clean URL of this page', () => {
    renderNavbarWithLocation('/en/project/17?prerender=1')
    expect(screen.getByText('it').closest('a')).toHaveAttribute('href', '/it/project/17')
    const dk = screen.getByText('dk').closest('a')
    expect(dk).toHaveAttribute('href', '/dk/project/17')
    expect(dk).toHaveAttribute('hreflang', 'da')
  })

  it('switches language in place on a plain click, keeping the query', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/en/services?ref=x')
    await user.click(screen.getByText('it'))
    expect(screen.getByTestId('location-display')).toHaveTextContent('/it/services?ref=x')
  })
})

describe('Desktop navbar – nav link clicks', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  // JSDOM doesn't process CSS media queries so desktop-nav-links stays
  // display:none; we skip the pointer-events check to test click handlers.
  function setupUser() {
    return userEvent.setup({ pointerEventsCheck: 0 })
  }

  function getDesktopLinks() {
    const container = document.querySelector('.desktop-nav-links')!
    return within(container as HTMLElement)
  }

  // Links, not buttons: search engines follow hrefs and never click. A home
  // section has no page of its own, so its href is the home plus the anchor.
  it('gives every desktop entry a real href', () => {
    renderNavbarWithLocation('/en/project/17')
    const hrefs = [...document.querySelectorAll('.desktop-nav-link')].map(a =>
      a.getAttribute('href'),
    )
    expect(hrefs).toEqual([
      '/en/home',
      '/en/about',
      '/en/home#websites-section',
      '/en/home#contacts-section',
      '/en/services',
      '/en/art',
      '/en/match',
    ])
  })

  it('leaves a modified click to the browser (open in new tab)', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/art')
    await user.keyboard('{Meta>}')
    await user.click(getDesktopLinks().getByText('About'))
    await user.keyboard('{/Meta}')
    // The in-app handler stood aside, so the router did not move.
    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/art')
  })

  it('renders all seven desktop nav links', () => {
    renderNavbarWithLocation('/en/home')
    const links = getDesktopLinks()
    expect(links.getByText('Home')).toBeInTheDocument()
    expect(links.getByText('About')).toBeInTheDocument()
    expect(links.getByText('Selected Work')).toBeInTheDocument()
    expect(links.getByText('Contact')).toBeInTheDocument()
    expect(links.getByText('Services')).toBeInTheDocument()
    expect(links.getByText('Discover my art')).toBeInTheDocument()
    expect(links.getByText('Do We Match?')).toBeInTheDocument()
    // Counted on purpose: adding an eighth entry has to break this test, since
    // the desktop bar has no room to spare at 1024px.
    expect(document.querySelectorAll('.desktop-nav-link')).toHaveLength(7)
  })

  it('routes the Services link to /:lang/services', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/it/home', 'it')
    await user.click(getDesktopLinks().getByText('Servizi'))
    expect(screen.getByTestId('location-display')).toHaveTextContent('/it/services')
  })

  it('marks Home as active on /en/home', () => {
    renderNavbarWithLocation('/en/home')
    const homeBtn = getDesktopLinks().getByText('Home')
    expect(homeBtn).toHaveAttribute('aria-current', 'page')
  })

  it('marks Discover my art as active on /en/art', () => {
    renderNavbarWithLocation('/en/art')
    const artBtn = getDesktopLinks().getByText('Discover my art')
    expect(artBtn).toHaveAttribute('aria-current', 'page')
  })

  it('marks Do We Match? as active on /en/match', () => {
    renderNavbarWithLocation('/en/match')
    const matchBtn = getDesktopLinks().getByText('Do We Match?')
    expect(matchBtn).toHaveAttribute('aria-current', 'page')
  })

  it('has at most one desktop nav link active at a time', () => {
    renderNavbarWithLocation('/en/home')
    let container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)

    renderNavbarWithLocation('/en/art')
    container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)

    renderNavbarWithLocation('/en/match')
    container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)
  })

  it('clicking Home navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/art')

    await user.click(getDesktopLinks().getByText('Home'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking Discover my art navigates to /en/art', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Discover my art'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/art')
  })

  it('clicking Do We Match? navigates to /en/match', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Do We Match?'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/match')
  })

  // About is the one nav entry that owns a real page. It used to scroll to the
  // home teaser, which left /about with no link from the navbar at all.
  it('clicking About on /home leaves home for /en/about', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('About'))

    // Not a scroll to #about-section any more: the navbar is the only place
    // that can hand /about an internal link, so it points at the page.
    // (getElementById is not a useful probe here — the scroll-spy calls it for
    // every HOME_SECTION_IDS entry on every render.)
    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/about')
  })

  it('clicking Selected Work on /home scrolls to websites-section (stays on /home)', async () => {
    const user = setupUser()
    const getElementSpy = vi.spyOn(document, 'getElementById')
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Selected Work'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
    expect(getElementSpy).toHaveBeenCalledWith('websites-section')
    getElementSpy.mockRestore()
  })

  it('clicking Contact on /home scrolls to contacts-section (stays on /home)', async () => {
    const user = setupUser()
    const getElementSpy = vi.spyOn(document, 'getElementById')
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Contact'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
    expect(getElementSpy).toHaveBeenCalledWith('contacts-section')
    getElementSpy.mockRestore()
  })

  it('clicking About from /art navigates to /en/about', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/art')

    await user.click(getDesktopLinks().getByText('About'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/about')
  })

  it('clicking Selected Work from /match navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/match')

    await user.click(getDesktopLinks().getByText('Selected Work'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking Contact from /art navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/art')

    await user.click(getDesktopLinks().getByText('Contact'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })
})

describe('Desktop navbar – logo button click', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  function getLogoButton() {
    return screen.getByRole('img', { name: /logo/i }).closest('a')!
  }

  it('links the logo to the home page in the current language', () => {
    renderNavbarWithLocation('/it/art', 'it')
    expect(getLogoButton()).toHaveAttribute('href', '/it/home')
  })

  it('clicking logo from /art navigates to /en/home', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/en/art')

    await user.click(getLogoButton())

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking logo from /match navigates to /en/home', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/en/match')

    await user.click(getLogoButton())

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking logo on /home stays on /en/home', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/en/home')

    await user.click(getLogoButton())

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking logo preserves language prefix (it)', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/it/art', 'it')

    await user.click(getLogoButton())

    expect(screen.getByTestId('location-display')).toHaveTextContent('/it/home')
  })
})
