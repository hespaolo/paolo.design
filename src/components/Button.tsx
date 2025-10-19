import { memo } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './Button.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'outline-dark'
  showHighlight?: boolean
}

const Button = memo(({ children, variant = 'primary', showHighlight = false, className = '', ...props }: ButtonProps) => {
  const classes = [
    'btn',
    `btn-${variant}`,
    className
  ].filter(Boolean).join(' ')

  return (
    <span className={showHighlight ? 'btn-wrap has-highlight' : 'btn-wrap'}>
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
