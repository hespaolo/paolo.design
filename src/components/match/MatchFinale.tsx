import { memo, useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { getMailtoUrl } from '../../config/contact'
import { useI18n } from '../../i18n'
import ButtonLink from '../common/ButtonLink'

interface MatchFinaleProps {
  likedCount: number
  totalCount: number
}

interface ConfettiParticle {
  id: number
  emoji: string
  dx: number
  dy: number
  rotate: number
  delay: number
  size: number
}

const CONFETTI_EMOJIS = ['💘', '💚', '✨', '💖', '🤍', '🧡']
const CONFETTI_COUNT = 26

function buildConfetti(): ConfettiParticle[] {
  return Array.from({ length: CONFETTI_COUNT }, (_, i) => {
    const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5
    const distance = 130 + Math.random() * 190
    return {
      id: i,
      emoji: CONFETTI_EMOJIS[i % CONFETTI_EMOJIS.length],
      dx: Math.cos(angle) * distance,
      // bias downward slightly so the burst reads as falling confetti
      dy: Math.sin(angle) * distance + 40,
      rotate: (Math.random() - 0.5) * 540,
      delay: Math.random() * 0.25,
      size: 16 + Math.random() * 16,
    }
  })
}

const MatchFinale = memo(({ likedCount, totalCount }: MatchFinaleProps) => {
  const { t } = useI18n()
  const reducedMotion = useReducedMotion()
  const confetti = useMemo(buildConfetti, [])

  const isMatch = likedCount > 0
  const title = t(isMatch ? 'match.finale.title_match' : 'match.finale.title_no_match')
  const message = t(isMatch ? 'match.finale.message_match' : 'match.finale.message_no_match')
    .replace('{count}', String(likedCount))
    .replace('{total}', String(totalCount))

  // Sequence: confetti + title burst first, CTA card joins once the moment lands
  const ctaDelay = reducedMotion ? 0 : 1.1

  return (
    <div
      id="match-finale"
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 overflow-hidden"
    >
      {!reducedMotion && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          {confetti.map(particle => (
            <motion.span
              key={particle.id}
              className="absolute left-1/2 select-none"
              style={{ fontSize: particle.size, top: '40%' }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
              animate={{
                x: particle.dx,
                y: particle.dy,
                scale: [0, 1.2, 1],
                opacity: [1, 1, 0],
                rotate: particle.rotate,
              }}
              transition={{ duration: 1.5, delay: particle.delay, ease: 'easeOut' }}
            >
              {particle.emoji}
            </motion.span>
          ))}
        </div>
      )}

      <motion.div
        id="match-finale-title"
        className="text-center"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.3, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', damping: 12, stiffness: 200 }}
      >
        <h2
          className="text-dt-2xl leading-10 md:text-dt-4xl md:leading-none font-extrabold mb-3"
          style={{
            backgroundImage: isMatch
              ? 'linear-gradient(135deg, var(--dt-color-match-nope-from), var(--dt-color-match-nope-to))'
              : 'linear-gradient(135deg, rgba(36, 36, 36, 0.95), rgba(36, 36, 36, 0.7))',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {title}
        </h2>
        <motion.p
          className="text-slate-700 text-dt-base leading-relaxed max-w-xs mx-auto"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reducedMotion ? 0 : 0.45 }}
        >
          {message}
        </motion.p>
      </motion.div>

      <motion.div
        id="match-finale-cta"
        className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] p-6 max-w-sm w-full"
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300, delay: ctaDelay }}
      >
        <div className="flex flex-col gap-3">
          {/* Both actions navigate (a mailto and a route), so they are ButtonLinks
              rather than Tailwind pills with their own fill: same capsule as the
              rest of the site, and the pink guard in design-system.spec.ts can see
              them. */}
          <ButtonLink to={getMailtoUrl()} variant="primary" size="md" className="w-full">
            <img src="/icons-match/email-icon.svg" alt="" className="w-5 h-5" />
            {t('match.finale.cta')}
          </ButtonLink>
          <ButtonLink
            to="/home"
            variant="light"
            size="md"
            className="w-full"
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
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
              />
            </svg>
            {t('match.finale.go_home')}
          </ButtonLink>
        </div>
      </motion.div>
    </div>
  )
})

MatchFinale.displayName = 'MatchFinale'

export default MatchFinale
