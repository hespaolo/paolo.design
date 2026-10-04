import { memo, useRef, useState, useCallback, useEffect } from 'react'
import Seo from '../components/seo/Seo'
import { useI18n } from '../i18n'
import './Queer.css'

function formatTime(seconds: number): string {
  const mins = Math.floor(Math.abs(seconds) / 60)
  const secs = Math.floor(Math.abs(seconds) % 60)
  const sign = seconds < 0 ? '-' : ''
  return `${sign}${mins}:${secs.toString().padStart(2, '0')}`
}

const ShuffleIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.06-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z" />
    <path d="M5.6 13.4C7.45 15.01 9.85 16 12.5 16c4.65 0 8.58-3.03 9.96-7.22L20.1 8c-1.05 3.19-4.06 5.5-7.6 5.5-1.95 0-3.73-.72-5.12-1.88L11 8H2v9l3.6-3.6z" />
  </svg>
)

const PrevIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
  </svg>
)

const PlayIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5v14l11-7z" />
  </svg>
)

const PauseIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
  </svg>
)

const NextIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
  </svg>
)

const QueueIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z" />
  </svg>
)

const CheckIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
  </svg>
)

const Queer = memo(() => {
  const { t } = useI18n()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onDurationChange = () => setDuration(audio.duration || 0)
    const onEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('loadedmetadata', onDurationChange)
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('loadedmetadata', onDurationChange)
      audio.removeEventListener('ended', onEnded)
    }
  }, [])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {})
    }
  }, [isPlaying])

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const audio = audioRef.current
      if (!audio || !duration) return
      const newTime = (parseFloat(e.target.value) / 100) * duration
      audio.currentTime = newTime
      setCurrentTime(newTime)
    },
    [duration],
  )

  const seekPercent = duration > 0 ? (currentTime / duration) * 100 : 0
  const remaining = duration > 0 ? -(duration - currentTime) : 0

  return (
    <div className="queer-page">
      <Seo routeKey="queer" />
      {/* Same as /world: a player UI whose first heading was an <h3>, with no
          <h1> above it. */}
      <h1 className="sr-only">{t('queer.heading')}</h1>
      <audio ref={audioRef} src="/contemporary/mi-piace.mp3" preload="metadata" />

      <div className="queer-player">
        <div className="queer-cover">
          <img src="/contemporary/teeth2.webp" alt="MI PIACE cover art" loading="lazy" />
        </div>

        <div className="queer-track-info">
          <div className="queer-track-text">
            <h2 className="queer-track-title">MI PIACE</h2>
            <div className="queer-track-artist-row">
              <span className="queer-explicit-badge">E</span>
              <p className="queer-track-artist">FUCKYOURCLIQUE</p>
            </div>
          </div>
          <span className="queer-liked-icon">
            <CheckIcon />
          </span>
        </div>

        <div className="queer-progress">
          <input
            type="range"
            className="queer-seek-bar"
            aria-label={t('queer.ctrl.seek')}
            min="0"
            max="100"
            step="0.1"
            value={seekPercent}
            onChange={handleSeek}
            style={{
              background: `linear-gradient(to right, #fff ${seekPercent}%, #535353 ${seekPercent}%)`,
            }}
          />
          <div className="queer-time-row">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(remaining)}</span>
          </div>
        </div>

        <div className="queer-controls">
          <button className="queer-ctrl-btn" aria-label={t('queer.ctrl.shuffle')} type="button">
            <ShuffleIcon />
          </button>
          <button className="queer-ctrl-btn" aria-label={t('queer.ctrl.previous')} type="button">
            <PrevIcon />
          </button>
          <button
            className="queer-ctrl-btn queer-ctrl-btn--play"
            aria-label={isPlaying ? t('queer.ctrl.pause') : t('queer.ctrl.play')}
            type="button"
            onClick={togglePlay}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button className="queer-ctrl-btn" aria-label={t('queer.ctrl.next')} type="button">
            <NextIcon />
          </button>
          <button className="queer-ctrl-btn" aria-label={t('queer.ctrl.queue')} type="button">
            <QueueIcon />
          </button>
        </div>
      </div>
    </div>
  )
})

Queer.displayName = 'Queer'

export default Queer
