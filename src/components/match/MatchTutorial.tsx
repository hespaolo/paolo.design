import { memo, useEffect, useState, useCallback, Fragment } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useI18n } from '../../i18n'
import Eyebrow from '../ui/Eyebrow'

// Debug mode: set to true to keep tutorial always visible
const DEBUG_MODE = false

const AUTO_DISMISS_DELAY = 3000 // 3 seconds

interface MatchTutorialProps {
  onDismiss?: () => void
}

// Hand tutorial image paths
const LEFT_HAND_TUTORIAL = '/icons-art/left hand tutorial.svg'
const RIGHT_HAND_TUTORIAL = '/icons-art/right hand tutorial.svg'

const MatchTutorial = memo(({ onDismiss }: MatchTutorialProps) => {
  const { t } = useI18n()
  const [isVisible, setIsVisible] = useState(true)

  const handleDismiss = useCallback(() => {
    if (DEBUG_MODE) return // Don't dismiss in debug mode
    setIsVisible(false)
    onDismiss?.()
  }, [onDismiss])

  // Auto-dismiss after delay (disabled in debug mode)
  useEffect(() => {
    if (!isVisible || DEBUG_MODE) return

    const timer = setTimeout(() => {
      handleDismiss()
    }, AUTO_DISMISS_DELAY)

    return () => clearTimeout(timer)
  }, [isVisible, handleDismiss])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          id="match-tutorial-overlay"
          className="match-tutorial-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={handleDismiss}
          onTouchStart={handleDismiss}
        >
          {/* Card area indicators */}
          <div className="match-tutorial-card-area">
            {/* Vertical dashed line dividing left/right */}
            <div className="match-tutorial-divider-vertical" />

            {/* Horizontal dashed line at top */}
            <div className="match-tutorial-divider-horizontal" />

            {/* Open Project indicator - top */}
            <div className="match-tutorial-indicator match-tutorial-open-project">
              <Eyebrow as="span" variant="meta" className="match-tutorial-label">
                {t('match.tutorial.open_project')}
              </Eyebrow>
              <img src={RIGHT_HAND_TUTORIAL} alt="" className="match-tutorial-hand" />
            </div>

            {/* Last Photo indicator - left side */}
            <div className="match-tutorial-indicator match-tutorial-last-photo">
              <img src={LEFT_HAND_TUTORIAL} alt="" className="match-tutorial-hand" />
              <Eyebrow as="span" variant="meta" className="match-tutorial-label">
                {t('match.tutorial.last_photo')}
              </Eyebrow>
            </div>

            {/* Next Photo indicator - right side */}
            <div className="match-tutorial-indicator match-tutorial-next-photo">
              <img src={RIGHT_HAND_TUTORIAL} alt="" className="match-tutorial-hand" />
              <Eyebrow as="span" variant="meta" className="match-tutorial-label">
                {t('match.tutorial.next_photo')}
              </Eyebrow>
            </div>
          </div>

          {/* Bottom controls indicators */}
          <div className="match-tutorial-controls-area">
            {/* Previous Project indicator - bottom left */}
            <div className="match-tutorial-indicator match-tutorial-previous-project">
              <img src={LEFT_HAND_TUTORIAL} alt="" className="match-tutorial-hand" />
              <Eyebrow as="span" variant="meta" className="match-tutorial-label">
                {t('match.tutorial.previous_project')}
              </Eyebrow>
            </div>

            {/* Like Project indicator - bottom right */}
            <div className="match-tutorial-indicator match-tutorial-like-project">
              <img src={RIGHT_HAND_TUTORIAL} alt="" className="match-tutorial-hand" />
              <Eyebrow as="span" variant="meta" className="match-tutorial-label">
                {t('match.tutorial.like_project')
                  .split(' ')
                  .map((word, index, array) => (
                    <Fragment key={index}>
                      {word}
                      {index < array.length - 1 && <br />}
                    </Fragment>
                  ))}
              </Eyebrow>
            </div>
          </div>

          {/* Tap to dismiss hint */}
          <Eyebrow as="div" variant="tag" className="match-tutorial-dismiss-hint">
            {t('match.tutorial.tap_to_dismiss')}
          </Eyebrow>
        </motion.div>
      )}
    </AnimatePresence>
  )
})

MatchTutorial.displayName = 'MatchTutorial'

export default MatchTutorial
