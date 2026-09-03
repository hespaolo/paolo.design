import { memo, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  getVideoState,
  nextVideo,
  previousVideo,
  seekVideo,
  subscribeVideo,
  togglePlayVideo,
  TV_PLAYLIST,
  type VideoState,
} from '../../utils/video'
import { useI18n } from '../../i18n'
import './TvControls.css'

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Playback bar for the TV of the room: play/pause, seek and clip switching.
 * It rides above the FloatingActionBar and borrows its glass, so the two read
 * as one tray rather than two competing bars.
 */
const TvControls = memo(() => {
  const { t } = useI18n()
  const [state, setState] = useState<VideoState>(() => getVideoState())

  useEffect(() => subscribeVideo(setState), [])

  const { index, label, isPlaying, currentTime, duration } = state

  return (
    <div className="tv-controls" id="tv-controls">
      <div className="tv-controls-row">
        <button
          type="button"
          className="tv-controls-btn"
          onClick={previousVideo}
          aria-label={t('aria.video_previous')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 6h2v12H7zm3.5 6L19 6v12z" />
          </svg>
        </button>

        <button
          type="button"
          className="tv-controls-btn tv-controls-btn-play"
          onClick={togglePlayVideo}
          aria-label={isPlaying ? t('aria.video_pause') : t('aria.video_play')}
        >
          {isPlaying ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 5h4v14H7zm6 0h4v14h-4z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className="tv-controls-btn"
          onClick={nextVideo}
          aria-label={t('aria.video_next')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M15 6h2v12h-2zM5 18l8.5-6L5 6z" />
          </svg>
        </button>

        <span className="tv-controls-time" aria-hidden="true">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          className="tv-controls-seek"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={event => seekVideo(Number(event.target.value))}
          aria-label={t('aria.video_seek')}
          aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
          disabled={!duration}
          style={
            {
              '--tv-progress': `${duration ? (currentTime / duration) * 100 : 0}%`,
            } as CSSProperties
          }
        />
      </div>

      <div className="tv-controls-meta">
        <span className="tv-controls-label">{label}</span>
        <span className="tv-controls-count">
          {index + 1} / {TV_PLAYLIST.length}
        </span>
      </div>
    </div>
  )
})

TvControls.displayName = 'TvControls'

export default TvControls
