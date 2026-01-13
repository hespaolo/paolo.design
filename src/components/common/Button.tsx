import { memo } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './Button.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'outline-dark' | 'outline-light' | 'circle' | 'match'
  size?: 'sm' | 'md' | 'lg'
  showHighlight?: boolean
}

const Button = memo(({ children, variant = 'primary', size = 'md', showHighlight = false, className = '', ...props }: ButtonProps) => {
  const classes = [
    'btn',
    `btn-${variant}`,
    `btn-size-${size}`,
    className
  ].filter(Boolean).join(' ')

  const wrapClasses = [
    'btn-wrap',
    showHighlight ? 'has-highlight' : '',
    variant === 'match' ? 'btn-wrap-match' : ''
  ].filter(Boolean).join(' ')

  return (
    <span className={wrapClasses}>
      {showHighlight && (
        <div className="btn-highlight-layer" aria-hidden="true">
          <div className="btn-highlight-blur1" />
          <div className="btn-highlight-blur2" />
        </div>
      )}
      <button className={classes} {...props}>
        <span className="btn-content">{children}</span>
      </button>
    </span>
  )
})

Button.displayName = 'Button'

export default Button
