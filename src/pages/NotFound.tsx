import { memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useI18n } from '../i18n'
import { useLangNavigate } from '../hooks/useLangNavigate'
import Button from '../components/common/Button'
import Seo from '../components/seo/Seo'
import './NotFound.css'

const NotFound = memo(() => {
  const { t } = useI18n()
  const navigateRaw = useNavigate()
  const navigate = useLangNavigate()

  return (
    <div className="not-found-page">
      <Seo routeKey="not-found" />
      <div className="not-found-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="not-found-content"
        >
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.6, ease: 'easeOut' }}
            className="not-found-title"
          >
            404
          </motion.h1>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: 'easeOut' }}
            className="not-found-subtitle"
          >
            {t('notFound.title')}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
            className="not-found-description"
          >
            {t('notFound.description')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6, ease: 'easeOut' }}
            className="not-found-actions"
          >
            
            <Button
              variant="secondary"
              onClick={() => navigateRaw(-1)}
            >
              ← {t('notFound.goBack')}
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate('/home')}
              showHighlight
            >
              {t('notFound.goHome')}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
})

NotFound.displayName = 'NotFound'

export default NotFound

