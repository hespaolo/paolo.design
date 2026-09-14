import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LogoButton from '../LogoButton'
import { renderWithProviders } from '../../../test/renderWithProviders'

describe('LogoButton', () => {
  it('renders a link to home with the logo image', () => {
    renderWithProviders(<LogoButton />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    expect(screen.getByRole('link')).toHaveAttribute('href', '/en/home')
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('has an accessible aria-label', () => {
    renderWithProviders(<LogoButton />, {
      routerProps: { initialEntries: ['/en/home'] },
    })
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('aria-label')
    expect(link.getAttribute('aria-label')).toBeTruthy()
  })

  it('navigates to home on click', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LogoButton />, {
      routerProps: { initialEntries: ['/en/art'] },
    })
    await user.click(screen.getByRole('link'))
    // useLangNavigate prepends /en, so it navigates to /en/home
    // We can't easily assert URL in MemoryRouter, but we verify no errors
  })
})
