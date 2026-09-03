import { memo, useEffect, useRef, useState } from 'react'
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
  // Position held while the thumb is being dragged. Without it the slider is a
  // controlled input fed by `timeupdate`, so four times a second the playhead
  // overwrites the value under the pointer and the thumb snaps back to the video
  // instead of following the hand.
  const [scrubTime, setScrubTime] = useState<number | null>(null)
  // A ref, not the state above: `change` arrives as its own native event, and the
  // handler must know the pointer is down without waiting for a re-render.
  const isDragging = useRef(false)

  useEffect(() => subscribeVideo(setState), [])

  const { index, label, isPlaying, currentTime, duration } = state
  const displayTime = scrubTime ?? currentTime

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
          {formatTime(displayTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          className="tv-controls-seek"
          /* The Art page runs useScrollLock, whose capture-phase touchmove listener
             cancels every move that does not start inside [data-scrollable]. That
             cancellation also kills the native drag of a range input, which left the
             seek bar tappable but not draggable on touch. */
          data-scrollable="true"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(displayTime, duration || 0)}
          onChange={event => {
            const time = Number(event.target.value)
            if (isDragging.current) setScrubTime(time)
            seekVideo(time)
          }}
          onPointerDown={() => {
            isDragging.current = true
            setScrubTime(Math.min(currentTime, duration || 0))
          }}
          onLostPointerCapture={() => {
            isDragging.current = false
            setScrubTime(null)
          }}
          onPointerUp={() => {
            isDragging.current = false
            setScrubTime(null)
          }}
          onPointerCancel={() => {
            isDragging.current = false
            setScrubTime(null)
          }}
          aria-label={t('aria.video_seek')}
          aria-valuetext={`${formatTime(displayTime)} / ${formatTime(duration)}`}
          disabled={!duration}
          style={
            {
              '--tv-progress': `${duration ? (displayTime / duration) * 100 : 0}%`,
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
