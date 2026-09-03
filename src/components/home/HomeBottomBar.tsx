import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../common/Button'
import ButtonLink from '../common/ButtonLink'
import './HomeBottomBar.css'

type ButtonVariant = 'primary' | 'secondary' | 'outline-dark' | 'outline-light' | 'match'

interface HomeBottomBarProps {
  leftText: string
  buttonLabel: string
  buttonTo?: string
  onButtonClick?: () => void
  buttonHighlight?: boolean
  buttonVariant?: ButtonVariant
  showLeftText?: boolean
  isVisible?: boolean
  /** Optional second button (e.g. "Queer?" on Contemporary mobile) */
  secondaryButtonLabel?: string
  secondaryButtonTo?: string
  secondaryButtonVariant?: ButtonVariant
}

const HomeBottomBar = memo(
  ({
    leftText,
    buttonLabel,
    buttonTo = '/art',
    onButtonClick,
    buttonHighlight = false,
    buttonVariant = 'primary',
    showLeftText = true,
    isVisible = true,
    secondaryButtonLabel,
    secondaryButtonTo,
    secondaryButtonVariant = 'outline-light',
  }: HomeBottomBarProps) => {
    const hasSecondary = Boolean(secondaryButtonLabel && secondaryButtonTo)

    const primaryButton = (
      <motion.div
        key={buttonLabel}
        initial={{ scale: 0.85, opacity: 0.8 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          duration: 0.4,
          // No gesture precedes this, so no overshoot: the same ease-out as the
          // rest of the chrome (--dt-transition-easing-cubic).
          ease: [0.16, 1, 0.3, 1],
        }}
        style={{ display: 'inline-block' }}
      >
        {onButtonClick ? (
          <Button
            onClick={onButtonClick}
            showHighlight={buttonHighlight}
            variant={buttonVariant}
            size="lg"
          >
            {buttonLabel}
          </Button>
        ) : (
          <ButtonLink
            to={buttonTo}
            showHighlight={buttonHighlight}
            variant={buttonVariant}
            size="lg"
            aria-label={buttonLabel}
          >
            {buttonLabel}
          </ButtonLink>
        )}
      </motion.div>
    )

    const secondaryButton = hasSecondary && (
      <motion.div
        key={secondaryButtonLabel}
        initial={{ scale: 0.85, opacity: 0.8 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        style={{ display: 'inline-block' }}
      >
        <ButtonLink
          to={secondaryButtonTo!}
          variant={secondaryButtonVariant}
          size="lg"
          aria-label={secondaryButtonLabel}
        >
          {secondaryButtonLabel}
        </ButtonLink>
      </motion.div>
    )

    return (
      <AnimatePresence>
        {isVisible && (
          // No landmark role: this bar lives inside <main>, and axe flags a
          // contentinfo that is not top-level (landmark-contentinfo-is-top-level).
          <motion.div
            className="home-bottom-bar"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <AnimatePresence mode="wait">
              {showLeftText && leftText && (
                <motion.p
                  key={leftText}
                  className="home-bottom-text"
                  // Visible from first paint: this bar is prerendered and is the LCP
                  // element on mobile, so an opacity:0 initial would keep it hidden
                  // until hydration. Exit/crossfade animations still run.
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                >
                  {leftText}
                </motion.p>
              )}
            </AnimatePresence>
            <div className={`home-bottom-bar-buttons${hasSecondary ? ' two-buttons' : ''}`}>
              {secondaryButton}
              {primaryButton}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    )
  },
)

HomeBottomBar.displayName = 'HomeBottomBar'

export default HomeBottomBar
