import { memo } from 'react'
import type { ReactNode } from 'react'
import LangLink from './LangLink'
import { trackClick } from '../../utils/analytics'
import type { ButtonSize, ButtonVariant } from './Button'
import './Button.css'

interface ButtonLinkProps {
  children: ReactNode
  /** Internal route (goes through LangLink) or an absolute/mailto URL. */
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
  /** The blurred halo behind the capsule, same layer `Button` draws. */
  showHighlight?: boolean
  className?: string
  trackingLabel?: string
  'aria-label'?: string
}

/** Anything with a scheme leaves the app; everything else is a route. */
const isExternal = (to: string) => /^(https?:|mailto:|tel:)/.test(to)

/**
 * The missing half of the button system.
 *
 * `Button` renders a `<button>`, so every call to action that navigates had to
 * draw its own capsule, and each one picked its own radius token. That is where
 * the squashed pills came from: `--dt-border-radius-circle` is 50%, which is a
 * circle on a square and an ellipse on anything else. Same classes as Button,
 * same geometry, on an anchor.
 *
 * The halo is the same `.btn-wrap` + `.btn-highlight-layer` pair as Button's,
 * so a link and a button with `showHighlight` glow identically. Before this the
 * pages that wanted a glowing link wrapped a `<button>` in a `LangLink`.
 */
const ButtonLink = memo(
  ({
    children,
    to,
    variant = 'primary',
    size = 'md',
    showHighlight = false,
    className = '',
    trackingLabel,
    ...rest
  }: ButtonLinkProps) => {
    const classes = ['btn', `btn-${variant}`, `btn-size-${size}`, className]
      .filter(Boolean)
      .join(' ')

    const wrapClasses = [
      'btn-wrap',
      showHighlight ? 'has-highlight' : '',
      variant === 'match' || variant === 'match-light' ? 'btn-wrap-match' : '',
    ]
      .filter(Boolean)
      .join(' ')

    const label =
      trackingLabel ?? (typeof children === 'string' ? children : undefined) ?? rest['aria-label']

    const track = () => trackClick(label ?? '(unlabeled)', { source: 'button-link', variant, size })

    const content = <span className="btn-content">{children}</span>

    let anchor: ReactNode
    if (isExternal(to)) {
      const external = /^https?:/.test(to)
      anchor = (
        <a
          className={classes}
          href={to}
          onClick={track}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          {...rest}
        >
          {content}
        </a>
      )
    } else {
      anchor = (
        <LangLink to={to} className={classes} onClick={track} {...rest}>
          {content}
        </LangLink>
      )
    }

    // Only the glowing link needs the wrapper: keeping plain links bare leaves
    // every existing layout exactly as it was.
    if (!showHighlight) return anchor

    return (
      <span className={wrapClasses}>
        <div className="btn-highlight-layer" aria-hidden="true">
          <div className="btn-highlight-blur1" />
          <div className="btn-highlight-blur2" />
        </div>
        {anchor}
      </span>
    )
  },
)

ButtonLink.displayName = 'ButtonLink'

export default ButtonLink
