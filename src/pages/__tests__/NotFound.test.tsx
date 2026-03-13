import { describe, it, expect } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NotFound from '../NotFound'
import { renderWithProviders } from '../../test/renderWithProviders'

describe('NotFound', () => {
  it('renders the 404 title', () => {
    renderWithProviders(<NotFound />, {
      routerProps: { initialEntries: ['/en/nonexistent'] },
    })
    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('renders the page-not-found description', () => {
    renderWithProviders(<NotFound />, {
      routerProps: { initialEntries: ['/en/nonexistent'] },
    })
    expect(screen.getByText('Page Not Found')).toBeInTheDocument()
  })

  it('renders Go Back and Go Home buttons', () => {
    renderWithProviders(<NotFound />, {
      routerProps: { initialEntries: ['/en/nonexistent'] },
    })
    const buttons = screen.getAllByRole('button')
    const buttonTexts = buttons.map(b => b.textContent)
    expect(buttonTexts.some(t => t?.includes('Go Back'))).toBe(true)
    expect(buttonTexts.some(t => t?.includes('Go to Home'))).toBe(true)
  })

  it('Go Home button can be clicked without errors', async () => {
    const user = userEvent.setup()
    renderWithProviders(<NotFound />, {
      routerProps: { initialEntries: ['/en/nonexistent'] },
    })
    const goHomeBtn = screen.getAllByRole('button').find(b => b.textContent?.includes('Go to Home'))
    expect(goHomeBtn).toBeDefined()
    await user.click(goHomeBtn!)
  })
})
