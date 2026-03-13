import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../common/Button'
import LangLink from '../common/LangLink'
import './HomeBottomBar.css'

interface HomeBottomBarProps {
  leftText: string
  buttonLabel: string
  buttonTo?: string
  onButtonClick?: () => void
  buttonHighlight?: boolean
  buttonVariant?: 'primary' | 'secondary' | 'outline-dark' | 'match'
  showLeftText?: boolean
  isVisible?: boolean
}

const HomeBottomBar = memo(({ leftText, buttonLabel, buttonTo = '/world', onButtonClick, buttonHighlight = false, buttonVariant = 'primary', showLeftText = true, isVisible = true }: HomeBottomBarProps) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          className="home-bottom-bar" 
          role="contentinfo"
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
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                {leftText}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.div
            key={buttonLabel}
            initial={{ scale: 0.85, opacity: 0.8 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ 
              duration: 0.4, 
              ease: [0.34, 1.56, 0.64, 1] // Custom easing for a nice bounce effect
            }}
            style={{ display: 'inline-block' }}
          >
            {onButtonClick ? (
              <Button onClick={onButtonClick} showHighlight={buttonHighlight} variant={buttonVariant}>{buttonLabel}</Button>
            ) : (
              <LangLink to={buttonTo} aria-label={buttonLabel} style={{ textDecoration: 'none', display: 'inline-block' }}>
                <Button showHighlight={buttonHighlight} variant={buttonVariant}>{buttonLabel}</Button>
              </LangLink>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )}
)

HomeBottomBar.displayName = 'HomeBottomBar'

export default HomeBottomBar
