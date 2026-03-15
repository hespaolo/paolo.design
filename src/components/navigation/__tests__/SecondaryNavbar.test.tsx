import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import SecondaryNavbar from '../SecondaryNavbar'
import { renderWithProviders } from '../../../test/renderWithProviders'
import { I18nProvider } from '../../../i18n'
import { ExpansionProvider } from '../../../contexts/ExpansionContext'

function LocationDisplay() {
  const loc = useLocation()
  return <div data-testid="location-display">{loc.pathname}{loc.search}</div>
}

function renderNavbarWithLocation(
  initialPath: string,
  lang: 'en' | 'it' | 'dk' = 'en',
) {
  return render(
    <I18nProvider defaultLang={lang}>
      <ExpansionProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <SecondaryNavbar />
          <LocationDisplay />
        </MemoryRouter>
      </ExpansionProvider>
    </I18nProvider>,
  )
}

describe('SecondaryNavbar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the menu toggle button', () => {
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByLabelText(/toggle menu/i)).toBeInTheDocument()
  })

  it('renders language selector buttons for all three languages', () => {
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByText('en')).toBeInTheDocument()
    expect(screen.getByText('dk')).toBeInTheDocument()
    expect(screen.getByText('it')).toBeInTheDocument()
  })

  it('toggles menu open on hamburger click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    const toggle = screen.getByLabelText(/toggle menu/i)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes menu on second hamburger click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SecondaryNavbar />, {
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
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    await user.click(screen.getByLabelText(/toggle menu/i))

    const overlay = screen.getByRole('dialog')
    expect(within(overlay).getByText('Home')).toBeInTheDocument()
    expect(within(overlay).getByText('About')).toBeInTheDocument()
    expect(within(overlay).getByText('Websites')).toBeInTheDocument()
    expect(within(overlay).getByText('Contacts & CV')).toBeInTheDocument()
    expect(within(overlay).getByText('My World')).toBeInTheDocument()
    expect(within(overlay).getByText('Do we Match?')).toBeInTheDocument()
  })

  it('closes menu when a menu item is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SecondaryNavbar />, {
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
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByRole('button', { name: 'Go to home' })).toBeInTheDocument()
  })

  it('marks the active language button', () => {
    renderWithProviders(<SecondaryNavbar />, {
      lang: 'en',
      routerProps: { initialEntries: ['/en/home'] },
    })
    const enBtn = screen.getByText('en').closest('button')
    expect(enBtn?.className).toContain('active')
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

  it('renders all six desktop nav links', () => {
    renderNavbarWithLocation('/en/home')
    const links = getDesktopLinks()
    expect(links.getByText('Home')).toBeInTheDocument()
    expect(links.getByText('About')).toBeInTheDocument()
    expect(links.getByText('Websites')).toBeInTheDocument()
    expect(links.getByText('Contacts & CV')).toBeInTheDocument()
    expect(links.getByText('My World')).toBeInTheDocument()
    expect(links.getByText('Do we Match?')).toBeInTheDocument()
  })

  it('marks Home as active on /en/home', () => {
    renderNavbarWithLocation('/en/home')
    const homeBtn = getDesktopLinks().getByText('Home')
    expect(homeBtn).toHaveAttribute('aria-current', 'page')
  })

  it('marks My World as active on /en/world', () => {
    renderNavbarWithLocation('/en/world')
    const worldBtn = getDesktopLinks().getByText('My World')
    expect(worldBtn).toHaveAttribute('aria-current', 'page')
  })

  it('marks Do we Match? as active on /en/match', () => {
    renderNavbarWithLocation('/en/match')
    const matchBtn = getDesktopLinks().getByText('Do we Match?')
    expect(matchBtn).toHaveAttribute('aria-current', 'page')
  })

  it('has at most one desktop nav link active at a time', () => {
    renderNavbarWithLocation('/en/home')
    let container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)

    renderNavbarWithLocation('/en/world')
    container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)

    renderNavbarWithLocation('/en/match')
    container = document.querySelector('.desktop-nav-links') as HTMLElement
    expect(container.querySelectorAll('.desktop-nav-link.active').length).toBe(1)
  })

  it('clicking Home navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/world')

    await user.click(getDesktopLinks().getByText('Home'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking My World navigates to /en/world', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('My World'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/world')
  })

  it('clicking Do we Match? navigates to /en/match', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Do we Match?'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/match')
  })

  it('clicking About on /home scrolls to about-section (stays on /home)', async () => {
    const user = setupUser()
    const getElementSpy = vi.spyOn(document, 'getElementById')
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('About'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
    expect(getElementSpy).toHaveBeenCalledWith('about-section')
    getElementSpy.mockRestore()
  })

  it('clicking Websites on /home scrolls to websites-section (stays on /home)', async () => {
    const user = setupUser()
    const getElementSpy = vi.spyOn(document, 'getElementById')
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Websites'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
    expect(getElementSpy).toHaveBeenCalledWith('websites-section')
    getElementSpy.mockRestore()
  })

  it('clicking Contacts & CV on /home scrolls to contacts-section (stays on /home)', async () => {
    const user = setupUser()
    const getElementSpy = vi.spyOn(document, 'getElementById')
    renderNavbarWithLocation('/en/home')

    await user.click(getDesktopLinks().getByText('Contacts & CV'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
    expect(getElementSpy).toHaveBeenCalledWith('contacts-section')
    getElementSpy.mockRestore()
  })

  it('clicking About from /world navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/world')

    await user.click(getDesktopLinks().getByText('About'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking Websites from /match navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/match')

    await user.click(getDesktopLinks().getByText('Websites'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })

  it('clicking Contacts & CV from /world navigates to /en/home', async () => {
    const user = setupUser()
    renderNavbarWithLocation('/en/world')

    await user.click(getDesktopLinks().getByText('Contacts & CV'))

    expect(screen.getByTestId('location-display')).toHaveTextContent('/en/home')
  })
})

describe('Desktop navbar – logo button click', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  function getLogoButton() {
    return screen.getByRole('img', { name: /logo/i }).closest('button')!
  }

  it('clicking logo from /world navigates to /en/home', async () => {
    const user = userEvent.setup()
    renderNavbarWithLocation('/en/world')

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
    renderNavbarWithLocation('/it/world', 'it')

    await user.click(getLogoButton())

    expect(screen.getByTestId('location-display')).toHaveTextContent('/it/home')
  })
})
