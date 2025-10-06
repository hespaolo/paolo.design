import { memo } from 'react'
import './LogoButton.css'
import paoloLogo from '../assets/paolodotdesign.svg'

interface LogoButtonProps {
  isExpanded: boolean
  onToggle: () => void
}

const LogoButton = memo(({ isExpanded, onToggle }: LogoButtonProps) => {
  const handleClick = () => {
    onToggle()
  }

  return (
    <div className={`logo-button-container ${isExpanded ? 'expanded' : ''}`}>
      <button 
        className="logo-button"
        onClick={handleClick}
        aria-label="Toggle navigation"
      >
        <img 
          src={paoloLogo} 
          alt="Paolo Design Logo" 
          className="hamburger-icon"
        />
      </button>
    </div>
  )
})

LogoButton.displayName = 'LogoButton'

export default LogoButton
