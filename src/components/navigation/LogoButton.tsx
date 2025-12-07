import { memo } from 'react'
import './LogoButton.css'
import paoloLogo from '../../assets/paolodotdesign.svg'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../../i18n'



const LogoButton = memo(() => {
  const navigate = useNavigate()
  const { t } = useI18n()
  const handleClick = () => {
    navigate('/home')
  }

  return (
    <div className={`logo-button-container`}>
      <button 
        className="logo-button"
        onClick={handleClick}
        aria-label={t('aria.go_to_homepage')}
        aria-controls="primary-navigation"
      >
        
          <img 
            src={paoloLogo} 
            alt={t('aria.logo_alt')} 
            className={`paolo-design-logo`}
          />
        
      </button>
    </div>
  )
})

LogoButton.displayName = 'LogoButton'

export default LogoButton
