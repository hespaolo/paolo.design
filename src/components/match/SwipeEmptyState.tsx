import { memo } from 'react'
import { motion } from 'framer-motion'
import { getMailtoUrl } from '../../config/contact'
import { useI18n } from '../../i18n'
import { useLangNavigate } from '../../hooks/useLangNavigate'

const SwipeEmptyState = memo(() => {
  const { t } = useI18n()
  const navigate = useLangNavigate()

  return (
    <div id="swipe-tinder-empty-state" className="absolute inset-0 flex items-center justify-center px-6">
      <motion.div
        id="swipe-tinder-empty-message"
        className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] p-8 max-w-sm w-full text-center"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      >
        <div className="text-4xl mb-4">✨</div>
        <h3 className="text-xl font-semibold text-slate-800 mb-2">{t('match.empty_state.title')}</h3>
        <p className="text-slate-600 text-sm leading-relaxed mb-6">{t('match.empty_state.message')}</p>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              window.location.href = getMailtoUrl()
            }}
            className="w-full py-3 px-6 rounded-full font-medium text-white transition-all hover:opacity-90 active:scale-95 flex items-center justify-center gap-2"
            style={{ backgroundColor: 'rgba(36, 36, 36, 0.95)' }}
          >
            <img src="/icons-match/email-icon.svg" alt="" className="w-5 h-5" />
            {t('match.empty_state.cta')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="w-full py-3 px-6 rounded-full font-medium transition-all hover:opacity-90 active:scale-95 flex items-center justify-center gap-2 border-2"
            style={{
              backgroundColor: 'white',
              color: 'rgba(36, 36, 36, 0.95)',
              borderColor: 'rgba(36, 36, 36, 0.95)',
            }}
            aria-label={t('aria.go_to_homepage')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            {t('match.empty_state.go_home')}
          </button>
        </div>
      </motion.div>
    </div>
  )
})

SwipeEmptyState.displayName = 'SwipeEmptyState'

export default SwipeEmptyState
