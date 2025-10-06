import './LogoButton.css'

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
        <div className="hamburger">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </button>
    </div>
  )
}
