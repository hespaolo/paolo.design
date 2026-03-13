import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SecondaryNavbar from '../SecondaryNavbar'
import { renderWithProviders } from '../../../test/renderWithProviders'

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

    expect(screen.getByText('Home')).toBeInTheDocument()
    expect(screen.getByText('About')).toBeInTheDocument()
    expect(screen.getByText('Websites')).toBeInTheDocument()
    expect(screen.getByText('Contacts & CV')).toBeInTheDocument()
    expect(screen.getByText('My World')).toBeInTheDocument()
    expect(screen.getByText('Do we Match?')).toBeInTheDocument()
  })

  it('closes menu when a menu item is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })

    const toggle = screen.getByLabelText(/toggle menu/i)
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByText('Home'))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('renders the center home button', () => {
    renderWithProviders(<SecondaryNavbar />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByLabelText(/go to home/i)).toBeInTheDocument()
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
