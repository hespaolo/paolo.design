import { memo } from 'react'
import './LogoButton.css'
import paoloLogo from '../../assets/paolodotdesign.svg'
import { useI18n } from '../../i18n'
import { useLangNavigate } from '../../hooks/useLangNavigate'
import { useRoutePageState } from '../../hooks/useRoutePageState'
import { stripLangPrefix } from '../../utils/routeState'

const LogoButton = memo(() => {
  const navigate = useLangNavigate()
  const { t } = useI18n()
  const { location } = useRoutePageState()
  const strippedPath = stripLangPrefix(location.pathname)

  const handleClick = () => {
    if (strippedPath === '/home' || strippedPath === '/contemporary') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      navigate('/home')
    }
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
