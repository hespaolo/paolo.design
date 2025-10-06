import { memo } from 'react'
import './LogoButton.css'
import paoloLogo from '../assets/paolodotdesign.svg'

interface LogoButtonProps {
  isExpanded: boolean
  onToggle: () => void
  pageType?: string
  theme?: string
}

const LogoButton = memo(({ isExpanded, onToggle, pageType = '', theme }: LogoButtonProps) => {
  const handleClick = () => {
    onToggle()
  }

  return (
    <div className={`logo-button-container ${isExpanded ? 'expanded' : ''} ${pageType}`}>
      <button 
        className="logo-button"
        onClick={handleClick}
        aria-label="Toggle navigation"
      >
        <img 
          src={paoloLogo} 
          alt="Paolo Design Logo" 
          className={`paolo-design-logo ${pageType} ${theme || ''}`}
        />
      </button>
    </div>
  )
})

LogoButton.displayName = 'LogoButton'

export default LogoButton
