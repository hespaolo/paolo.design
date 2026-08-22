import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PriceRoll, { nextOffset, PRICE_ROLL_BOUNDS } from '../PriceRoll'

const { HOME, SLOTS } = PRICE_ROLL_BOUNDS

/* The odometer's only real logic is where a digit column travels to, and it was
   wrong in a way nothing catches by looking: the strip was 40 slots and 45 of
   the 200 possible transitions needed up to 48, so those columns rendered blank
   until a timer put them back. "da 2.500 €" → "da 3.000 €" hit it on the 5.
   Exhaustive, because 200 cases is nothing and a spot check is what missed it. */
describe('nextOffset', () => {
  const ALL = [] as Array<{ from: number; digit: number; dir: 1 | -1; to: number }>
  for (let start = 0; start < 10; start++) {
    for (let digit = 0; digit < 10; digit++) {
      for (const dir of [1, -1] as const) {
        const from = HOME + start
        ALL.push({ from, digit, dir, to: nextOffset(from, digit, dir) })
      }
    }
  }

  it('covers every digit pair in both directions', () => {
    expect(ALL).toHaveLength(200)
  })

  it('never leaves the strip', () => {
    const off = ALL.filter(c => c.to < 0 || c.to > SLOTS - 1)
    expect(off.map(c => `${c.from}→${c.digit} dir ${c.dir} = slot ${c.to}`)).toEqual([])
  })

  it('always lands on the requested numeral', () => {
    const wrong = ALL.filter(c => ((c.to % 10) + 10) % 10 !== c.digit)
    expect(wrong).toEqual([])
  })

  it('always moves, and only in the given direction', () => {
    // A column whose digit does not change still turns a full circle: that is
    // what makes the row read as one mechanism rather than four digits.
    const stuck = ALL.filter(c => (c.dir > 0 ? c.to <= c.from : c.to >= c.from))
    expect(stuck).toEqual([])
    const short = ALL.filter(c => Math.abs(c.to - c.from) < 10)
    expect(short).toEqual([])
  })
})

describe('PriceRoll', () => {
  it('exposes the plain price to assistive tech, once', () => {
    const { container } = render(<PriceRoll value="da 2.500 €" />)
    const sr = container.querySelectorAll('.sr-only')
    expect(sr).toHaveLength(1)
    expect(sr[0]).toHaveTextContent('da 2.500 €')
    expect(sr[0]).toHaveAttribute('aria-live', 'polite')
  })

  it('hides the moving copy from assistive tech', () => {
    const { container } = render(<PriceRoll value="da 2.500 €" />)
    expect(container.querySelector('.price-roll-visual')).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders one column per digit and keeps the separators as text', () => {
    const { container } = render(<PriceRoll value="da 2.500 €" />)
    expect(container.querySelectorAll('.price-roll-digit')).toHaveLength(4)
    // The euro sign and the "da" are not boxed: boxing them breaks the kerning.
    expect(screen.getAllByText('€').length).toBeGreaterThan(0)
  })
})
