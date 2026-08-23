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
 */
const ButtonLink = memo(
  ({
    children,
    to,
    variant = 'primary',
    size = 'md',
    className = '',
    trackingLabel,
    ...rest
  }: ButtonLinkProps) => {
    const classes = ['btn', `btn-${variant}`, `btn-size-${size}`, className]
      .filter(Boolean)
      .join(' ')

    const label =
      trackingLabel ?? (typeof children === 'string' ? children : undefined) ?? rest['aria-label']

    const track = () => trackClick(label ?? '(unlabeled)', { source: 'button-link', variant, size })

    const content = <span className="btn-content">{children}</span>

    if (isExternal(to)) {
      const external = /^https?:/.test(to)
      return (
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
    }

    return (
      <LangLink to={to} className={classes} onClick={track} {...rest}>
        {content}
      </LangLink>
    )
  },
)

ButtonLink.displayName = 'ButtonLink'

export default ButtonLink
