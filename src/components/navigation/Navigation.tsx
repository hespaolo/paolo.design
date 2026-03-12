import { memo } from 'react'
import LogoButton from './LogoButton'
import { useI18n } from '../../i18n'
import { useExpansion } from '../../contexts/ExpansionContext'
import { useHideOnScroll } from '../../hooks/useHideOnScroll'
import { useRoutePageState } from '../../hooks/useRoutePageState'
import './Navigation.css'

const Navigation = memo(() => {
  const { t } = useI18n()
  const { isExpanded } = useExpansion()
  const { pageType } = useRoutePageState()
  const hidden = useHideOnScroll({ disabled: pageType === 'match-page' })

  return (
    <nav className={`navigation ${hidden || isExpanded ? 'hide-nav' : ''}`} aria-label={t('aria.primary_nav')}>
      <div className={`nav-container ${pageType}`}>
        <LogoButton />
      </div>
    </nav>
  )
})

Navigation.displayName = 'Navigation'

export default Navigation
