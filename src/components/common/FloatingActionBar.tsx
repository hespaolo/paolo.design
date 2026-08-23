import { memo, useMemo } from 'react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import LangLink from './LangLink'
import './FloatingActionBar.css'

/**
 * One floating action. Exactly one destination must be given: `to` for an
 * in-app route (localised by LangLink), `href` for an external URL or mailto,
 * or `onClick` for an in-page action.
 */
export interface FloatingAction {
  /** Stable identity across renders — drives the enter/exit animation. */
  id: string
  label: string
  icon?: ReactNode
  /** `primary` is the filled one; a bar should carry at most one. */
  tone?: 'primary' | 'secondary'
  to?: string
  href?: string
  /** Receives the event: an action that opens something anchored to the press
   *  (the site chooser) needs to know where the press landed. */
  onClick?: (event: ReactMouseEvent) => void
  /** Opens in a new tab; adds rel="noopener noreferrer". */
  external?: boolean
  disabled?: boolean
  /** Renders as a square icon button and hides the label (still read by AT). */
  iconOnly?: boolean
  ariaLabel?: string
}

interface FloatingActionBarProps {
  actions: FloatingAction[]
  /** Slides the whole tray out of the way (e.g. while a lightbox is open). */
  hidden?: boolean
  /**
   * The page behind the tray. `dark` (default) is the case-study look: white
   * label on 15% glass. `light` inverts it for the cream pages — see the
   * surface variants in FloatingActionBar.css.
   */
  surface?: 'dark' | 'light'
  /** Extra class on the fixed positioner, for per-page z-index or offsets. */
  className?: string
  /** Names the toolbar for screen readers. */
  ariaLabel?: string
}

// Slightly overdamped spring: the tray settles without a visible bounce, which
// is what makes the width change read as liquid rather than as a slide.
const TRAY_SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 } as const
const ITEM_SPRING = { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 } as const

/**
 * The floating glass tray first built for the project page, lifted out so every
 * page can use it.
 *
 * Its one real trick: the tray is a layout-animated container and each action
 * enters and leaves through AnimatePresence, so adding or removing a button
 * makes the glass grow or shrink around it instead of snapping to a new width.
 *
 * `AnimatePresence initial={false}` matters beyond taste — scripts/prerender.mjs
 * captures the DOM after hydration, so a mount animation could be caught
 * mid-flight and frozen into the static HTML at partial opacity.
 */
const FloatingActionBar = memo(
  ({
    actions,
    hidden = false,
    surface = 'dark',
    className = '',
    ariaLabel,
  }: FloatingActionBarProps) => {
    const reduce = useReducedMotion()

    const traySpring = useMemo(() => (reduce ? { duration: 0 } : TRAY_SPRING), [reduce])
    const itemSpring = useMemo(() => (reduce ? { duration: 0 } : ITEM_SPRING), [reduce])
    const itemHidden = useMemo(
      () =>
        reduce
          ? { opacity: 0, scale: 1, filter: 'blur(0px)' }
          : { opacity: 0, scale: 0.82, filter: 'blur(5px)' },
      [reduce],
    )

    return (
      <div
        className={`fab-dock${surface === 'light' ? ' fab-dock--on-light' : ''}${
          hidden ? ' is-hidden' : ''
        } ${className}`.trim()}
      >
        <AnimatePresence initial={false}>
          {actions.length > 0 && (
            <motion.div
              layout
              className="fab-tray"
              role="toolbar"
              aria-label={ariaLabel}
              initial={itemHidden}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={itemHidden}
              transition={traySpring}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {actions.map(action => {
                  const {
                    id,
                    label,
                    icon,
                    tone = 'secondary',
                    to,
                    href,
                    onClick,
                    external,
                    disabled,
                    iconOnly,
                    ariaLabel: itemAria,
                  } = action

                  const classes = [
                    'fab-action',
                    `fab-action--${tone}`,
                    iconOnly ? 'fab-action--icon' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')

                  const content = (
                    <>
                      {icon}
                      {iconOnly ? <span className="sr-only">{label}</span> : <span>{label}</span>}
                    </>
                  )

                  let control: ReactNode
                  if (to) {
                    control = (
                      <LangLink to={to} className={classes} aria-label={itemAria ?? label}>
                        {content}
                      </LangLink>
                    )
                  } else if (href) {
                    control = (
                      <a
                        className={classes}
                        href={href}
                        onClick={onClick}
                        aria-label={itemAria ?? label}
                        {...(external
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : undefined)}
                      >
                        {content}
                      </a>
                    )
                  } else {
                    control = (
                      <button
                        type="button"
                        className={classes}
                        onClick={onClick}
                        disabled={disabled}
                        aria-label={itemAria ?? label}
                      >
                        {content}
                      </button>
                    )
                  }

                  return (
                    <motion.div
                      key={id}
                      layout
                      className={`fab-slot${iconOnly ? ' fab-slot--icon' : ''}`}
                      initial={itemHidden}
                      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                      exit={itemHidden}
                      transition={itemSpring}
                    >
                      {control}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  },
)

FloatingActionBar.displayName = 'FloatingActionBar'

export default FloatingActionBar
