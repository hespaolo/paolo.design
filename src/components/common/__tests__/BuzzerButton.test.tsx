import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import BuzzerButton from '../BuzzerButton'

describe('BuzzerButton', () => {
  it('renders the buzzer text', () => {
    render(<BuzzerButton />)
    expect(screen.getByText("suona l'allarme")).toBeInTheDocument()
  })

  it('renders a button element', () => {
    render(<BuzzerButton />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('fires onPress callback on pointer down', () => {
    const onPress = vi.fn()
    render(<BuzzerButton onPress={onPress} />)
    fireEvent.pointerDown(screen.getByRole('button'))
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('adds pressed class on pointer down', () => {
    render(<BuzzerButton />)
    const button = screen.getByRole('button')
    expect(button.className).not.toContain('buzzer-button--pressed')
    fireEvent.pointerDown(button)
    expect(button.className).toContain('buzzer-button--pressed')
  })
})
