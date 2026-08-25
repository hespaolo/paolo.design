import { useCallback, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { spring } from '../../utils/springs'
import './SegmentedControl.css'

/**
 * Segmented control (tablist pattern).
 *
 * One component for the two places that used to draw their own: the
 * websites / everything-else switch on the home page and the tier switcher on
 * the services page. The active option is a sliding thumb (framer `layoutId`),
 * the colours come from the `surface`, everything else — roving tabIndex,
 * arrow keys, the ids the panels are wired to — lives here once.
 *
 * Ids: the tab is `${idPrefix}-tab-${id}`, the panel it controls is
 * `${idPrefix}-view-${id}` unless the caller hands in `panelId`. The caller
 * still owns the panels; it puts `role="tabpanel"` and
 * `aria-labelledby=<tab id>` on them.
 */
export interface SegmentedItem {
  id: string
  label: ReactNode
  /** Small count pill after the label. */
  count?: number
  /** Rides the rim of the option, above it. Decorative: aria-hidden. */
  badge?: ReactNode
  /** Keeps the accent ring on the thumb while this option is selected. */
  accent?: boolean
}

export interface SegmentedControlProps {
  items: SegmentedItem[]
  value: string
  onChange: (id: string) => void
  idPrefix: string
  /** Panel id per item, when the caller's ids do not follow `${idPrefix}-view-${id}`. */
  panelId?: (id: string) => string
  /** Full-width row, every option the same width. Default: sized by the labels. */
  fill?: boolean
  surface?: 'light' | 'dark'
  /** framer layoutId for the thumb. Defaults to `${idPrefix}-seg-thumb`; must be unique per page. */
  layoutId?: string
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}

const KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End']

const SegmentedControl = ({
  items,
  value,
  onChange,
  idPrefix,
  panelId,
  fill = false,
  surface = 'light',
  layoutId,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: SegmentedControlProps) => {
  const reduce = useReducedMotion()
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  const thumbTransition = reduce ? { duration: 0 } : spring(0.35)
  const thumbId = layoutId ?? `${idPrefix}-seg-thumb`
  const panelFor = panelId ?? ((id: string) => `${idPrefix}-view-${id}`)

  // Arrow keys wrap, Home/End jump. Selection and focus move together, so the
  // roving tabIndex always sits on the option the reader is on.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (!KEYS.includes(e.key)) return
      e.preventDefault()
      const ids = items.map(item => item.id)
      const current = Math.max(0, ids.indexOf(value))
      const last = ids.length - 1
      const nextIndex =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? last
            : (current + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length
      const next = ids[nextIndex]
      onChange(next)
      buttons.current.get(next)?.focus()
    },
    [items, value, onChange],
  )

  return (
    <div
      className={`seg-control${fill ? ' seg-control--fill' : ''}${className ? ` ${className}` : ''}`}
      data-surface={surface}
      role="tablist"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onKeyDown={handleKeyDown}
    >
      {items.map(item => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            ref={el => {
              if (el) buttons.current.set(item.id, el)
              else buttons.current.delete(item.id)
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${item.id}`}
            aria-selected={active}
            aria-controls={panelFor(item.id)}
            tabIndex={active ? 0 : -1}
            className={`seg-option${active ? ' is-active' : ''}${item.accent ? ' seg-option--accent' : ''}`}
            onClick={() => onChange(item.id)}
          >
            {active && (
              <motion.span layoutId={thumbId} className="seg-thumb" transition={thumbTransition} />
            )}
            <span className="seg-label">{item.label}</span>
            {item.count !== undefined && <span className="seg-count">{item.count}</span>}
            {item.badge !== undefined && (
              <span className="seg-badge" aria-hidden="true">
                {item.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default SegmentedControl
