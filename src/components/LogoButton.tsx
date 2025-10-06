import './LogoButton.css'
import paoloLogo from '../assets/paolodotdesign.svg'

interface LogoButtonProps {
  isExpanded: boolean
  onToggle: () => void
}

export default function LogoButton({ isExpanded, onToggle }: LogoButtonProps) {
  const handleClick = () => {
    console.log('LogoButton: Clicked, current state:', isExpanded)
    onToggle()
  }

  console.log('LogoButton: Rendering with isExpanded:', isExpanded)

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
}
