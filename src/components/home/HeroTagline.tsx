import { memo, useEffect, useRef } from 'react'
import { useI18n } from '../../i18n'
import './HeroTagline.css'

/** How far the 3D word tilts, in degrees, at the edge of the viewport. */
const MAX_TILT = 22
/** Gyroscope readings are noisy; this keeps the word from twitching. */
const SMOOTHING = 0.12

/**
 * The hero's second line, with two words that behave instead of just sitting
 * there: **3D** is extruded and tilts toward the pointer (or the phone's
 * tilt), **web** runs a chromatic glitch.
 *
 * The words are separate i18n keys because the text around them changes shape
 * per language — "per il 3D sul web", "for 3D on the web", "for 3D på nettet" —
 * so the effects can't be attached by splitting one string on a space.
 *
 * Everything degrades to plain text: the base transform is zero rotation and
 * the glitch lives in pseudo-elements, so the prerendered HTML is readable with
 * no JS and this stays a safe LCP element.
 */
const HeroTagline = memo(() => {
  const { t } = useI18n()
  const wordRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = wordRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // target vs current, so the word eases toward the input instead of snapping
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let frame = 0

    const tick = () => {
      currentX += (targetX - currentX) * SMOOTHING
      currentY += (targetY - currentY) * SMOOTHING
      el.style.setProperty('--tilt-x', `${currentX.toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${currentY.toFixed(2)}deg`)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const onPointer = (e: PointerEvent) => {
      const { innerWidth: w, innerHeight: h } = window
      // -1..1 from the centre of the viewport
      targetY = ((e.clientX - w / 2) / (w / 2)) * MAX_TILT
      targetX = -((e.clientY - h / 2) / (h / 2)) * MAX_TILT
    }

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return
      // gamma is left/right tilt, beta front/back; both clamped so a phone held
      // at a normal angle doesn't peg the rotation at its limit
      targetY = Math.max(-MAX_TILT, Math.min(MAX_TILT, e.gamma))
      targetX = Math.max(-MAX_TILT, Math.min(MAX_TILT, (e.beta ?? 0) - 45))
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    // iOS 13+ gates this behind requestPermission(), which needs a user gesture.
    // Asking on load would be refused and is bad manners, so there the word
    // simply stays still rather than nagging.
    window.addEventListener('deviceorientation', onOrientation, true)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onOrientation, true)
    }
  }, [])

  const web = t('home.tagline.web')

  return (
    <p className="home-subtitle hero-tagline">
      {t('home.tagline.prefix')}
      {t('home.tagline.before_3d')}
      <span className="hero-tagline-3d" ref={wordRef}>
        {t('home.tagline.3d')}
      </span>
      {t('home.tagline.between')}
      {/* data-text feeds the two offset copies the glitch is made of */}
      <span className="hero-tagline-glitch" data-text={web}>
        {web}
      </span>
      {t('home.tagline.after')}
    </p>
  )
})

HeroTagline.displayName = 'HeroTagline'

export default HeroTagline
