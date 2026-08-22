import { memo } from 'react'
import { getMailtoUrl } from '../../config/contact'
import { useI18n } from '../../i18n'
import { trackClick } from '../../utils/analytics'

interface SwipeControlsProps {
  canGoBack: boolean
  onGoBack: () => void
  onSwipeLeft: () => void
  onSwipeRight: () => void
}

const SwipeControls = memo(
  ({ canGoBack, onGoBack, onSwipeLeft, onSwipeRight }: SwipeControlsProps) => {
    const { t } = useI18n()

    return (
      <div
        id="swipe-tinder-controls"
        className="flex items-center z-20 mx-auto"
        style={{
          flexShrink: 0,
          position: 'relative',
          minWidth: '300px',
          maxWidth: '430px',
          width: '100%',
        }}
      >
        <div className="flex-1 flex justify-start pl-4">
          <button
            id="back-button"
            type="button"
            onClick={() => {
              trackClick('swipe-back', { source: 'swipe-controls' })
              onGoBack()
            }}
            disabled={!canGoBack}
            className="swipe-control-button swipe-control-button--compact rounded-full border border-gray-200 shadow-lg active:scale-95 transition-all flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label={t('aria.back')}
          >
            <img
              src="/icons-match/back-icon.svg"
              alt={t('aria.back')}
              className="swipe-control-icon w-5 h-5"
            />
          </button>
        </div>

        <div className="flex items-center justify-center" style={{ gap: '12px' }}>
          <button
            id="swipe-dislike-button"
            type="button"
            onClick={onSwipeLeft}
            className="swipe-control-button swipe-control-button--primary w-14 h-14 rounded-full border border-gray-200 shadow-lg active:scale-95 transition-all flex items-center justify-center"
            aria-label={t('aria.nope')}
          >
            <img
              src="/icons-match/x-icon-dislike.svg"
              alt={t('aria.dislike')}
              className="swipe-control-icon swipe-control-icon--large w-8 h-8"
            />
          </button>
          <button
            id="swipe-email-button"
            type="button"
            onClick={() => {
              trackClick('swipe-email', { source: 'swipe-controls' })
              window.location.href = getMailtoUrl()
            }}
            className="swipe-control-button swipe-control-button--compact rounded-full border border-gray-200 shadow-lg active:scale-95 transition-all flex items-center justify-center"
            aria-label={t('aria.email')}
          >
            <img
              src="/icons-match/email-icon.svg"
              alt={t('aria.email')}
              className="swipe-control-icon w-5 h-5"
            />
          </button>
          <button
            id="swipe-like-button"
            type="button"
            onClick={onSwipeRight}
            className="swipe-control-button swipe-control-button--primary w-14 h-14 rounded-full border border-gray-200 shadow-lg active:scale-95 transition-all flex items-center justify-center"
            aria-label={t('aria.like')}
          >
            <img
              src="/icons-match/heart-icon-like.svg"
              alt={t('aria.like')}
              className="swipe-control-icon swipe-control-icon--large w-8 h-8"
            />
          </button>
        </div>

        <div className="flex-1" />
      </div>
    )
  },
)

SwipeControls.displayName = 'SwipeControls'

export default SwipeControls
