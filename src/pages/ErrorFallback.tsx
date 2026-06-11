import { memo } from 'react'
import { motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { useLangNavigate } from '../hooks/useLangNavigate'
import Button from '../components/common/Button'
import './ErrorFallback.css'

const ErrorFallback = memo(() => {
  const { t } = useI18n()
  const navigate = useLangNavigate()

  return (
    <div className="error-page">
      <div className="error-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="error-content"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.6, ease: 'easeOut' }}
            className="error-glyph"
            aria-hidden="true"
          >
            !
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
            className="error-title"
          >
            {t('error.title')}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
            className="error-description"
          >
            {t('error.description')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6, ease: 'easeOut' }}
            className="error-actions"
          >
            <Button
              variant="secondary"
              onClick={() => navigate('/home')}
            >
              {t('error.goHome')}
            </Button>
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
              showHighlight
            >
              {t('error.reload')}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
})

ErrorFallback.displayName = 'ErrorFallback'

export default ErrorFallback
