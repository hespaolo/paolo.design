import { memo, useCallback } from 'react'
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react'
import { trackClick } from '../../utils/analytics'
import './Button.css'

/** Every variant is a colour decision; states come from the base rule. */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'match'
  | 'match-light'
  | 'accent'
  | 'light'
  | 'outline-light'
  | 'outline-dark'
  | 'ghost'
  | 'circle'

export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  showHighlight?: boolean
  trackingLabel?: string
}

const Button = memo(
  ({
    children,
    variant = 'primary',
    size = 'md',
    showHighlight = false,
    className = '',
    trackingLabel,
    onClick,
    ...props
  }: ButtonProps) => {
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

    const handleClick = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        const label =
          trackingLabel ??
          (typeof children === 'string' ? children : undefined) ??
          props['aria-label'] ??
          props.title ??
          '(unlabeled)'
        trackClick(label, { source: 'button', variant, size })
        onClick?.(event)
      },
      [trackingLabel, children, props, variant, size, onClick],
    )

    return (
      <span className={wrapClasses}>
        {showHighlight && (
          <div className="btn-highlight-layer" aria-hidden="true">
            <div className="btn-highlight-blur1" />
            <div className="btn-highlight-blur2" />
          </div>
        )}
        <button className={classes} onClick={handleClick} {...props}>
          <span className="btn-content">{children}</span>
        </button>
      </span>
    )
  },
)

Button.displayName = 'Button'

export default Button
