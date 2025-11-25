import { memo } from 'react'
import './LogoButton.css'
import paoloLogo from '../../assets/paolodotdesign.svg'
import { useNavigate } from 'react-router-dom'



const LogoButton = memo(() => {
  const navigate = useNavigate()
  const handleClick = () => {
    navigate('/home')
  }

  return (
    <div className={`logo-button-container`}>
      <button 
        className="logo-button"
        onClick={handleClick}
        aria-label="Go to homepage"
        aria-controls="primary-navigation"
      >
        
          <img 
            src={paoloLogo} 
            alt="Paolo Design Logo" 
            className={`paolo-design-logo`}
          />
        
      </button>
    </div>
  )
})

LogoButton.displayName = 'LogoButton'

export default LogoButton
