import { memo, useRef, useCallback, useEffect, useState, useMemo } from 'react'
import BuzzerButton from '../components/common/BuzzerButton'
import Seo from '../components/seo/Seo'
import tokens from '../utils/designTokens'
import './AllarmeRegio.css'

const ALARM_AUDIO_SRC = '/audios/Emergency Meeting Call Among us .wav'
const SIREN_EMOJI = '🚨'
const SIREN_COUNT = 55

const ALARM_API_URL = import.meta.env.VITE_ALARM_API_URL as string | undefined

function triggerTelegramBot() {
  if (!ALARM_API_URL) return
  fetch(ALARM_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  }).catch(() => {})
}

function createSirenPositions(count: number) {
  return Array.from({ length: count }, () => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    duration: 1 + Math.random() * 0.6,
    size: 0.8 + Math.random() * 1.2,
  }))
}

const AllarmeRegio = memo(() => {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [sirenShowerKey, setSirenShowerKey] = useState(0)
  const sirenPositions = useMemo(
    () => (sirenShowerKey > 0 ? createSirenPositions(SIREN_COUNT) : []),
    [sirenShowerKey]
  )

  useEffect(() => {
    audioRef.current = new Audio(ALARM_AUDIO_SRC)
    audioRef.current.preload = 'auto'
    audioRef.current.load()
    return () => {
      audioRef.current = null
    }
  }, [])

  const handleBuzzerPress = useCallback(() => {
    if (!audioRef.current) return
    audioRef.current.currentTime = 0
    audioRef.current.play().catch(() => {})

    triggerTelegramBot()
    setSirenShowerKey((k) => k + 1)
  }, [])

  return (
    <div
      style={{
        minHeight: '100vh',
        background: tokens.color.base.black,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        textAlign: 'center',
        gap: '40px',
      }}
    >
      <Seo routeKey="allarme-regio" />
      <div style={{ maxWidth: 480 }}>
        <h1
          style={{
            fontFamily: tokens.typography.fontFamily.heading,
            fontSize: tokens.typography.fontSize['4xl'],
            fontWeight: tokens.typography.fontWeight.bold,
            color: tokens.color.base.white,
            textTransform: 'uppercase',
            letterSpacing: tokens.typography.letterSpacing.wide,
            marginBottom: '16px',
          }}
        >
          attiva allarme regio
        </h1>
        <p
          style={{
            fontFamily: tokens.typography.fontFamily.primary,
            fontSize: tokens.typography.fontSize.base,
            lineHeight: tokens.typography.lineHeight.relaxed,
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          Ciao studente di dig, unisciti al{' '}
          <a
            href="https://t.me/+NC7U1AC1XFRiNWY8"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontWeight: 'bold',
              textDecoration: 'underline',
              color: 'rgba(255,255,255,0.9)',
            }}
          >
            canale Allarme Regio
          </a>{' '}
          su Telegram per ricevere gli avvisi, poi clicca qui sotto per attivare
          l'allarme. Evita stragi di ritardi su hyperplanning con un semplice tap
        </p>
      </div>

      <BuzzerButton onPress={handleBuzzerPress} />

      <div style={{ maxWidth: 480 }}>
        <h2
          style={{
            fontFamily: tokens.typography.fontFamily.heading,
            fontSize: tokens.typography.fontSize.lg,
            fontWeight: tokens.typography.fontWeight.bold,
            color: tokens.color.base.white,
            textTransform: 'uppercase',
            letterSpacing: tokens.typography.letterSpacing.wide,
            marginBottom: '12px',
          }}
        >
          la storia vera
        </h2>
        <p
          style={{
            fontFamily: tokens.typography.fontFamily.primary,
            fontSize: tokens.typography.fontSize.sm,
            lineHeight: tokens.typography.lineHeight.relaxed,
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          IAAD ha due sedi: Via Pisa e Regio Parco. Ogni volta che la lezione era
          a Regio Parco, qualcuno finiva per sbaglio a Via Pisa. Così ho coniato
          "allarme regio" 🚨 sul gruppo WhatsApp della classe, e il termine è
          stato adottato spontaneamente da tutti. Al terzo anno, con le skill
          maturate, il meme è diventato uno strumento vero: un canale Telegram e
          questo bottone, che chiunque della classe può premere per avvisare
          tutti gli altri. Da problema ricorrente a strumento con utenti reali.
        </p>
      </div>

      {sirenShowerKey > 0 && (
        <div
          className="siren-shower"
          key={sirenShowerKey}
          aria-hidden
        >
          {sirenPositions.map((pos, i) => (
            <span
              key={i}
              className="siren-shower__emoji"
              style={{
                left: `${pos.left}%`,
                animationDelay: `${pos.delay}s`,
                animationDuration: `${pos.duration}s`,
                fontSize: `clamp(1.5rem, ${pos.size * 4}vw, 3rem)`,
              }}
            >
              {SIREN_EMOJI}
            </span>
          ))}
        </div>
      )}
    </div>
  )
})

AllarmeRegio.displayName = 'AllarmeRegio'

export default AllarmeRegio
