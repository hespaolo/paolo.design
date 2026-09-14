import { memo } from 'react'
import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import './LogoButton.css'
import paoloLogo from '../../assets/paolodotdesign.svg'
import { useI18n } from '../../i18n'
import { useLangNavigate } from '../../hooks/useLangNavigate'
import { useRoutePageState } from '../../hooks/useRoutePageState'
import { stripLangPrefix } from '../../utils/routeState'
import { isPlainLeftClick } from '../../utils/linkClick'

// A link to the home page, not a button: it is on every page, and as a button
// it was a way home that no crawler could follow. Same clicks as before.
const LogoButton = memo(() => {
  const navigate = useLangNavigate()
  const { t, lang } = useI18n()
  const { location } = useRoutePageState()
  const strippedPath = stripLangPrefix(location.pathname)

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    if (strippedPath === '/home' || strippedPath === '/contemporary') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      navigate('/home')
    }
  }

  return (
    <div className={`logo-button-container`}>
      <Link
        to={`/${lang}/home`}
        className="logo-button"
        onClick={handleClick}
        aria-label={t('aria.go_to_homepage')}
      >
        <img src={paoloLogo} alt={t('aria.logo_alt')} className={`paolo-design-logo`} />
      </Link>
    </div>
  )
})

LogoButton.displayName = 'LogoButton'

export default LogoButton
