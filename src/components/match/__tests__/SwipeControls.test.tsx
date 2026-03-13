import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SwipeControls from '../SwipeControls'
import { renderWithProviders } from '../../../test/renderWithProviders'

const defaultProps = {
  canGoBack: true,
  onGoBack: vi.fn(),
  onSwipeLeft: vi.fn(),
  onSwipeRight: vi.fn(),
}

describe('SwipeControls', () => {
  it('renders all four control buttons', () => {
    renderWithProviders(<SwipeControls {...defaultProps} />, {
      routerProps: { initialEntries: ['/en/match'] },
    })
    expect(screen.getByLabelText(/back/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nope/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/like/i)).toBeInTheDocument()
  })

  it('fires onGoBack when back button is clicked', async () => {
    const onGoBack = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <SwipeControls {...defaultProps} onGoBack={onGoBack} />,
      { routerProps: { initialEntries: ['/en/match'] } },
    )
    await user.click(screen.getByLabelText(/back/i))
    expect(onGoBack).toHaveBeenCalledOnce()
  })

  it('fires onSwipeLeft when dislike button is clicked', async () => {
    const onSwipeLeft = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <SwipeControls {...defaultProps} onSwipeLeft={onSwipeLeft} />,
      { routerProps: { initialEntries: ['/en/match'] } },
    )
    await user.click(screen.getByLabelText(/nope/i))
    expect(onSwipeLeft).toHaveBeenCalledOnce()
  })

  it('fires onSwipeRight when like button is clicked', async () => {
    const onSwipeRight = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(
      <SwipeControls {...defaultProps} onSwipeRight={onSwipeRight} />,
      { routerProps: { initialEntries: ['/en/match'] } },
    )
    await user.click(screen.getByLabelText(/like/i))
    expect(onSwipeRight).toHaveBeenCalledOnce()
  })

  it('disables back button when canGoBack is false', () => {
    renderWithProviders(
      <SwipeControls {...defaultProps} canGoBack={false} />,
      { routerProps: { initialEntries: ['/en/match'] } },
    )
    expect(screen.getByLabelText(/back/i)).toBeDisabled()
  })

  it('enables back button when canGoBack is true', () => {
    renderWithProviders(
      <SwipeControls {...defaultProps} canGoBack={true} />,
      { routerProps: { initialEntries: ['/en/match'] } },
    )
    expect(screen.getByLabelText(/back/i)).toBeEnabled()
  })
})
