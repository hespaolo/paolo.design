import { memo, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import './PriceRoll.css'

/* Odometer for the package prices.

   Every digit is its own column of stacked numerals; changing the price moves
   each column with a CSS `transform`, so the whole thing composites on the GPU
   — no rAF loop, no per-frame JS, nothing Safari iOS has to think about.

   Every column spins, not only the ones whose digit actually changes, and all
   of them spin the same way: up when the total goes up, down when it comes back
   down. That is what makes it read as one mechanism rather than four
   independent digits, and it is why the strip carries four copies of 0-9
   (REPEATS) — a column needs somewhere to travel through a full extra turn
   before it lands.

   Once the spin is over the offsets snap back into the middle copy with the
   transition off. Nothing moves: slot n and slot n+10 are the same numeral.

   Baseline, the fiddly part: an `overflow: hidden` inline-block takes its
   bottom margin edge as baseline, which would drop the digits below the "da"
   and the "€" around them. So the column itself has no overflow — it holds an
   invisible ghost digit that sets both its width and its baseline — and the
   moving strip is clipped by an absolutely positioned window on top of it. */

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/** Extra whole turns on top of the shortest path to the new digit. */
const TURNS = 1
/** Resting cycle. Must clear 9 + 10*TURNS going down, so 20 with one turn. */
const HOME = 20
/* Copies of 0-9 in the strip.

   The bound, because getting it wrong is invisible until it isn't: a column
   starts anywhere in [HOME, HOME+9] and travels up to (9 + 10*TURNS), so the
   furthest slot it can reach is HOME + 9 + 9 + 10*TURNS = 48, and the strip
   needs to be at least that long. It was 40, which meant 45 of the 200 possible
   digit transitions ran off the end and left the column blank until the timer
   below put it back — "2.500 → 3.000" hit it on the 5, which is how it was
   found. Five copies leave one slot of headroom on top of 48. */
const REPEATS = 5
const SLOTS = REPEATS * 10

/** Spin length: long enough to read as a mechanism, short enough to feel like a reply. */
const SPIN_MS = 1100
/** Mechanical-counter cascade: the last digit lands first, the rest follow. */
const STEP_MS = 55

type PriceRollProps = {
  /** The full localised price, e.g. "da 5.000 €" or "from €5,000". */
  value: string
  /** Extra class on the wrapper. */
  className?: string
}

const digitsOf = (s: string) => [...s].filter(c => c >= '0' && c <= '9').map(Number)
const amountOf = (s: string) => Number(digitsOf(s).join('')) || 0
const restingOffsets = (s: string) => digitsOf(s).map(d => HOME + d)

/**
 * Where one column travels to. Exported only so the arithmetic can be tested:
 * it is four lines that are wrong in a way you cannot see until a specific pair
 * of digits meets a specific direction, which is how the strip came to be too
 * short for 45 of the 200 possible transitions.
 *
 * @param from  current slot, expected inside the resting cycle [HOME, HOME+9]
 * @param digit the numeral to land on
 * @param dir   +1 when the total goes up, -1 when it comes back down
 */
export function nextOffset(from: number, digit: number, dir: 1 | -1): number {
  // Shortest path to the new digit in the chosen direction, plus the whole
  // turns that make a column with an unchanged digit move too.
  const step = (((dir > 0 ? digit - from : from - digit) % 10) + 10) % 10
  return from + dir * (step + 10 * TURNS)
}

/** Slot count the strip must have for {@link nextOffset} to stay on it. */
export const PRICE_ROLL_BOUNDS = { HOME, SLOTS, TURNS }

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PriceRoll = memo(({ value, className }: PriceRollProps) => {
  const chars = [...value]
  const [offsets, setOffsets] = useState<number[]>(() => restingOffsets(value))
  const [spinning, setSpinning] = useState(false)
  const previous = useRef(value)

  useEffect(() => {
    if (previous.current === value) return
    const goingUp = amountOf(value) >= amountOf(previous.current)
    previous.current = value

    const targets = digitsOf(value)
    if (prefersReducedMotion()) {
      setOffsets(restingOffsets(value))
      return
    }

    const dir = goingUp ? 1 : -1

    /* Two commits, because the switch can be flipped again mid-spin.

       First: land whatever is in flight on its resting slot, with the
       transition off. Same numeral (slot n and n+10 are the same digit), so
       nothing moves in the normal case — and in the interrupted case the
       column snaps to the digit it was already heading for instead of
       compounding its offset until it walks off the end of the strip.

       Then, next frame, spin from that known-good base. */
    setSpinning(false)
    setOffsets(current => current.map(o => HOME + (((o % 10) + 10) % 10)))

    let settle = 0
    const frame = requestAnimationFrame(() => {
      setOffsets(current => targets.map((d, i) => nextOffset(current[i] ?? HOME + d, d, dir)))
      setSpinning(true)

      settle = window.setTimeout(
        () => {
          setSpinning(false)
          // Same numeral, back in the middle of the strip, transition off.
          setOffsets(current => current.map(o => HOME + (((o % 10) + 10) % 10)))
        },
        SPIN_MS + STEP_MS * targets.length + 80,
      )
    })

    return () => {
      cancelAnimationFrame(frame)
      if (settle) window.clearTimeout(settle)
    }
  }, [value])

  const digitCount = chars.reduce((n, c) => (c >= '0' && c <= '9' ? n + 1 : n), 0)
  let digitIndex = -1

  return (
    <span
      className={`price-roll${spinning ? ' is-spinning' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--price-roll-spin': `${SPIN_MS}ms` } as CSSProperties}
    >
      {/* The moving version is decorative — assistive tech reads the plain
          string below, once, instead of forty numerals per column. */}
      <span className="price-roll-visual" aria-hidden="true">
        {chars.map((char, i) => {
          // Plain inline text, not a box: boxing the separators would break the
          // font kerning, and a lone space inside an inline-block collapses to
          // nothing — hence the non-breaking space.
          if (char < '0' || char > '9') {
            return <span key={i}>{char === ' ' ? ' ' : char}</span>
          }
          digitIndex += 1
          const offset = offsets[digitIndex] ?? HOME + Number(char)
          const style = {
            '--price-roll-shift': `-${((offset * 100) / SLOTS).toFixed(4)}%`,
            // Counted from the right, so the cascade is stable when the prefix
            // ("da", "from", "fra") changes length between languages.
            '--price-roll-delay': `${(digitCount - 1 - digitIndex) * STEP_MS}ms`,
          } as CSSProperties
          return (
            <span key={i} className="price-roll-digit">
              <span className="price-roll-ghost">0</span>
              <span className="price-roll-window">
                <span className="price-roll-strip" style={style}>
                  {Array.from({ length: SLOTS }, (_, s) => (
                    <span key={s}>{DIGITS[s % 10]}</span>
                  ))}
                </span>
              </span>
            </span>
          )
        })}
      </span>
      {/* aria-live so flipping the add-on switch says the new total out loud
          instead of silently changing a number nobody can see. */}
      <span className="sr-only" aria-live="polite">
        {value}
      </span>
    </span>
  )
})

PriceRoll.displayName = 'PriceRoll'

export default PriceRoll
