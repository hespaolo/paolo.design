import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Button from '../Button'

describe('Button', () => {
  it('renders children text', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument()
  })

  it('applies the default primary variant class', () => {
    render(<Button>Primary</Button>)
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('btn-primary')
    expect(btn.className).toContain('btn-size-md')
  })

  it.each(['primary', 'secondary', 'outline-dark', 'outline-light', 'circle', 'match'] as const)(
    'applies variant class for "%s"',
    variant => {
      render(<Button variant={variant}>V</Button>)
      expect(screen.getByRole('button').className).toContain(`btn-${variant}`)
    },
  )

  it.each(['sm', 'md', 'lg'] as const)('applies size class for "%s"', size => {
    render(<Button size={size}>S</Button>)
    expect(screen.getByRole('button').className).toContain(`btn-size-${size}`)
  })

  it('adds highlight layer when showHighlight is true', () => {
    const { container } = render(<Button showHighlight>Glow</Button>)
    expect(container.querySelector('.btn-highlight-layer')).toBeInTheDocument()
    expect(container.querySelector('.has-highlight')).toBeInTheDocument()
  })

  it('does not render highlight layer by default', () => {
    const { container } = render(<Button>No glow</Button>)
    expect(container.querySelector('.btn-highlight-layer')).not.toBeInTheDocument()
  })

  it('fires onClick handler', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not fire onClick when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} disabled>
        Disabled
      </Button>,
    )
    await user.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('passes through additional className', () => {
    render(<Button className="extra-class">Custom</Button>)
    expect(screen.getByRole('button').className).toContain('extra-class')
  })

  it('adds btn-wrap-match class for match variant', () => {
    const { container } = render(<Button variant="match">Match</Button>)
    expect(container.querySelector('.btn-wrap-match')).toBeInTheDocument()
  })
})
