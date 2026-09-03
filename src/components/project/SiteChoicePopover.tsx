import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AnimationEvent } from 'react'
import { useI18n } from '../../i18n'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { trackClick } from '../../utils/analytics'
import type { ProjectSiteLink } from '../../config/projectSiteLinks'
import Eyebrow from '../ui/Eyebrow'
import './SiteChoicePopover.css'

export interface SiteChoicePopoverProps {
  links: ProjectSiteLink[]
  /** Where the click came from, so the tray can grow out of it. */
  origin: { x: number; y: number } | null
  onClose: () => void
  /** For the analytics label, so a choice can be told from the project it is on. */
  projectId?: number | string
}

/* Longer than the exit animation, so `onClose` still fires when the animation
   never runs (an old browser, a test runner). */
const EXIT_FALLBACK_MS = 450

/**
 * Three deliveries, one button.
 *
 * NOBS shipped a kiosk, a 3D thank you page and a set of renders, and "open the
 * site" cannot mean all three. Rather than three buttons crowding the tray for
 * every other project, the one button opens this: a small glass tray that grows
 * out of the point you pressed, in the same language as the panels on the
 * services page.
 *
 * The callers mount it while open and drop it on `onClose`, so the exit lives
 * here: every close first shrinks the tray back into the press point, and only
 * then hands over to `onClose`.
 */
const SiteChoicePopover = memo(({ links, origin, onClose, projectId }: SiteChoicePopoverProps) => {
  const { t } = useI18n()
  const trayRef = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const exitTimer = useRef<number | null>(null)

  useFocusTrap(trayRef, true)

  // The tray grows from the press. Measured after layout: it is centred on the
  // viewport, so where the press landed on the button is not where it lands here.
  useLayoutEffect(() => {
    const tray = trayRef.current
    if (!tray || !origin) return
    const rect = tray.getBoundingClientRect()
    const clamp = (value: number) => Math.max(0, Math.min(100, value))
    tray.style.setProperty('--reveal-x', `${clamp(((origin.x - rect.left) / rect.width) * 100)}%`)
    tray.style.setProperty('--reveal-y', `${clamp(((origin.y - rect.top) / rect.height) * 100)}%`)
  }, [origin])

  useEffect(() => {
    trayRef.current?.querySelector<HTMLAnchorElement>('a')?.focus()
  }, [])

  useEffect(
    () => () => {
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
    },
    [],
  )

  const requestClose = useCallback(() => {
    if (exitTimer.current !== null) return
    setClosing(true)
    exitTimer.current = window.setTimeout(onClose, EXIT_FALLBACK_MS)
  }, [onClose])

  const handleAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLDivElement>) => {
      // The options' entrance ends bubble up here too: only the tray's own
      // exit hands over.
      if (!closing || event.target !== event.currentTarget) return
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
      onClose()
    },
    [closing, onClose],
  )

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!trayRef.current?.contains(event.target as Node)) requestClose()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose()
    }
    // Pointer events on the document, not a scrim: a scrim over a tray this
    // small reads as a modal, and this is a choice, not a step.
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [requestClose])

  const handlePick = useCallback(
    (link: ProjectSiteLink) => {
      trackClick(`site-choice-${link.id}`, {
        source: 'site-choice',
        project_id: String(projectId ?? ''),
        destination: link.url,
      })
      requestClose()
    },
    [requestClose, projectId],
  )

  return (
    <div
      className={`site-choice${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="false"
      aria-label={t('project.site_choice.title')}
      ref={trayRef}
      onAnimationEnd={handleAnimationEnd}
    >
      <Eyebrow variant="quiet" className="site-choice-title">
        {t('project.site_choice.title')}
      </Eyebrow>
      <ul className="site-choice-list">
        {links.map(link => (
          <li key={link.id}>
            <a
              className="site-choice-option"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handlePick(link)}
            >
              <span>{t(`project.site_choice.${link.id}`)}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
})

SiteChoicePopover.displayName = 'SiteChoicePopover'

export default SiteChoicePopover
