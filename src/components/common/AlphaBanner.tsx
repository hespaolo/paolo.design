import { memo } from 'react'
import { useI18n } from '../../i18n'
import './AlphaBanner.css'

const AlphaBanner = memo(() => {
  const { t } = useI18n()
  const bannerText = t('banner.alpha')

  return (
    <div className="alpha-banner" role="banner" aria-label={t('banner.alpha.aria')}>
      <div className="alpha-banner__track">
        <div className="alpha-banner__content">
          {/* Repeat text multiple times for seamless loop */}
          {[...Array(8)].map((_, i) => (
            <span key={i} className="alpha-banner__text">
              {bannerText}
              <span className="alpha-banner__separator">✦</span>
            </span>
          ))}
        </div>
        <div className="alpha-banner__content" aria-hidden="true">
          {[...Array(8)].map((_, i) => (
            <span key={i} className="alpha-banner__text">
              {bannerText}
              <span className="alpha-banner__separator">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
})

AlphaBanner.displayName = 'AlphaBanner'

export default AlphaBanner
