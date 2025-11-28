import { memo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../common/Button'
import './HomeBottomBar.css'

interface HomeBottomBarProps {
  leftText: string
  buttonLabel: string
  buttonTo?: string
  onButtonClick?: () => void
  buttonHighlight?: boolean
  buttonVariant?: 'primary' | 'secondary' | 'outline-dark' | 'match'
  showLeftText?: boolean
}

const HomeBottomBar = memo(({ leftText, buttonLabel, buttonTo = '/world', onButtonClick, buttonHighlight = false, buttonVariant = 'primary', showLeftText = true }: HomeBottomBarProps) => {
  return (
    <div className="home-bottom-bar" role="contentinfo">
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
          <Link to={buttonTo} aria-label={buttonLabel} style={{ textDecoration: 'none', display: 'inline-block' }}>
            <Button showHighlight={buttonHighlight} variant={buttonVariant}>{buttonLabel}</Button>
          </Link>
        )}
      </motion.div>
    </div>
  )}
)

HomeBottomBar.displayName = 'HomeBottomBar'

export default HomeBottomBar
