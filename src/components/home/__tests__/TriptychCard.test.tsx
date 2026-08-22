import { describe, it, expect, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TriptychCard from '../TriptychCard'
import { renderWithProviders } from '../../../test/renderWithProviders'

function renderCard() {
  return renderWithProviders(
    <TriptychCard
      variant="designer"
      heading="DESIGNER"
      imageSrc="/about/nerd.webp"
      imageAlt="portrait"
      chips={['UI/UX', '3D']}
      back="A **hackathon win** and a degree at 110."
      openLabel="Reveal the DESIGNER side"
      backLabel="Back"
      moreLabel="The whole path"
    />,
    { routerProps: { initialEntries: ['/en/home'] } },
  )
}

describe('TriptychCard', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts on the front face', () => {
    const { container } = renderCard()
    const front = screen.getByRole('button', { name: 'Reveal the DESIGNER side' })
    expect(front).toHaveAttribute('aria-expanded', 'false')
    expect(container.querySelector('.triptych-card')).toHaveAttribute('data-flipped', 'false')
  })

  it('flips on tap and back again', async () => {
    const user = userEvent.setup()
    const { container } = renderCard()
    const card = container.querySelector('.triptych-card')!

    await user.click(screen.getByRole('button', { name: 'Reveal the DESIGNER side' }))
    expect(card).toHaveAttribute('data-flipped', 'true')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(card).toHaveAttribute('data-flipped', 'false')
  })

  // Same reasoning as the services page: the copy has to be in the markup for
  // the prerender and for AI crawlers, whichever face is showing.
  it('keeps the back copy in the DOM while the front is showing', () => {
    renderCard()
    expect(screen.getByText(/hackathon win/i)).toBeInTheDocument()
  })

  // The hidden face must not be reachable by keyboard or announced.
  it('marks the hidden face inert', async () => {
    const user = userEvent.setup()
    const { container } = renderCard()
    const back = container.querySelector('.triptych-card-face--back')!
    const front = container.querySelector('.triptych-card-face--front')!

    expect(back).toHaveAttribute('inert')
    expect(front).not.toHaveAttribute('inert')

    await user.click(screen.getByRole('button', { name: 'Reveal the DESIGNER side' }))
    expect(back).not.toHaveAttribute('inert')
    expect(front).toHaveAttribute('inert')
  })

  it('flips back on a click anywhere on the back face', async () => {
    const user = userEvent.setup()
    const { container } = renderCard()
    const card = container.querySelector('.triptych-card')!

    await user.click(screen.getByRole('button', { name: 'Reveal the DESIGNER side' }))
    await user.click(container.querySelector('.triptych-card-back-copy') as HTMLElement)
    expect(card).toHaveAttribute('data-flipped', 'false')
  })

  // The click that flips the card must not also fire when the point of the
  // click was to follow the link or press the explicit button.
  it('does not flip back when the about link is clicked', async () => {
    const user = userEvent.setup()
    const { container } = renderCard()
    const card = container.querySelector('.triptych-card')!

    await user.click(screen.getByRole('button', { name: 'Reveal the DESIGNER side' }))
    await user.click(screen.getByRole('link', { name: /The whole path/ }))
    expect(card).toHaveAttribute('data-flipped', 'true')
  })

  it('links the back face to the about page', () => {
    const { container } = renderCard()
    const back = container.querySelector('.triptych-card-face--back') as HTMLElement
    expect(within(back).getByRole('link', { name: /The whole path/ })).toHaveAttribute(
      'href',
      '/en/about',
    )
  })
})
