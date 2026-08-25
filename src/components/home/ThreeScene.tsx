import React, {
  memo,
  Component,
  Suspense,
  lazy,
  useMemo,
  useRef,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
// Deep imports (not the `@react-three/drei` barrel): importing from the barrel
// pulls in drei's heavy optional deps — troika-three-text, lottie, opentype —
// even though the sphere only uses these two helpers, bloating the lazy chunk
// by ~1.1MB. The per-module paths reference only what they need.
import { AdaptiveDpr } from '@react-three/drei/core/AdaptiveDpr'

// OrbitControls drags in three-stdlib (~heavy) and is only used when zoom is
// enabled — which the sphere background never does. Split it into its own async
// chunk so it stays off the critical three.js path for the home/contemporary
// hero; it loads on demand only when a caller passes enableZoom.
const OrbitControls = lazy(() =>
  import('@react-three/drei/core/OrbitControls').then(m => ({ default: m.OrbitControls })),
)
import { ScrollContext, useScroll } from '../../contexts/ScrollContext'
import { probeWebGL, getRendererOptions } from '../../utils/webgl'
import { useI18n } from '../../i18n'
import type { ReactNode } from 'react'

interface ThreeSceneProps {
  children: ReactNode
  enableZoom?: boolean
  cameraPosition?: [number, number, number]
  fov?: number
  backgroundColor?: string
  asBackground?: boolean
  trackScroll?: boolean
}

/* Context-loss recovery tuning.
   three.js preventDefault()s `webglcontextlost`, which asks the browser to try
   restoring the same context. We give that path RESTORE_TIMEOUT_MS; if no
   `webglcontextrestored` arrives we remount the Canvas (fresh canvas = fresh
   context), up to MAX_RESTORE_ATTEMPTS times before surrendering to a retry UI.
   A context that stays alive STABLE_RESET_MS resets the attempt budget. */
const MAX_RESTORE_ATTEMPTS = 3
const RESTORE_TIMEOUT_MS = 3000
const STABLE_RESET_MS = 30000

/* Scroll progress past which the Home sphere is invisible (PaoloSfera fades out
   at 0.15) — safe to stop the render loop. Hysteresis avoids flapping. */
const IDLE_ENTER = 0.32
const IDLE_EXIT = 0.28

/** Catches synchronous Canvas/context-creation failures so a GPU-less remount
    shows the local retry panel instead of the app-level crash screen. */
class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

const ThreeScene = memo(
  ({
    children,
    enableZoom = false,
    cameraPosition = [0, 0, 5],
    fov = 60,
    backgroundColor = '#000',
    asBackground = false,
    trackScroll = false,
  }: ThreeSceneProps) => {
    const { t } = useI18n()
    const [webglAvailable] = useState(probeWebGL)
    const [canvasKey, setCanvasKey] = useState(0)
    const [failed, setFailed] = useState(false)
    const attemptsRef = useRef(0)
    const restoreTimerRef = useRef<number | null>(null)
    const stableTimerRef = useRef<number | null>(null)

    // Scroll progress lives in a ref so scrolling never re-renders the Canvas
    // tree — consumers (PaoloSfera, ScrollCameraController) read it per-frame.
    const progressRef = useRef(0)
    const scrollValue = useMemo(() => ({ progressRef }), [])
    // The only scroll-driven state: pause the render loop once the sphere has
    // fully faded out (saves GPU/battery on the long Home scroll).
    const [idle, setIdle] = useState(false)
    const idleRef = useRef(false)

    useEffect(() => {
      if (!trackScroll) return

      const handleScroll = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop
        const docHeight = document.documentElement.scrollHeight - window.innerHeight
        const progress = docHeight > 0 ? scrollTop / docHeight : 0
        progressRef.current = progress
        if (!idleRef.current && progress > IDLE_ENTER) {
          idleRef.current = true
          setIdle(true)
        } else if (idleRef.current && progress < IDLE_EXIT) {
          idleRef.current = false
          setIdle(false)
        }
      }

      window.addEventListener('scroll', handleScroll, { passive: true })
      handleScroll() // Initial call

      return () => window.removeEventListener('scroll', handleScroll)
    }, [trackScroll])

    const clearTimers = useCallback(() => {
      if (restoreTimerRef.current !== null) {
        window.clearTimeout(restoreTimerRef.current)
        restoreTimerRef.current = null
      }
      if (stableTimerRef.current !== null) {
        window.clearTimeout(stableTimerRef.current)
        stableTimerRef.current = null
      }
    }, [])

    useEffect(() => clearTimers, [clearTimers])

    const startStableTimer = useCallback(() => {
      if (stableTimerRef.current !== null) window.clearTimeout(stableTimerRef.current)
      stableTimerRef.current = window.setTimeout(() => {
        attemptsRef.current = 0
      }, STABLE_RESET_MS)
    }, [])

    const handleRetry = useCallback(() => {
      attemptsRef.current = 0
      setFailed(false)
      setCanvasKey(k => k + 1)
    }, [])

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

    const overlayStyle: React.CSSProperties = {
      width: '100%',
      // Height comes from .fixed-viewport-layer when this is the fixed
      // background: dvh stops at the iOS floating bar, lvh runs under it.
      height: asBackground ? undefined : '100dvh',
      background: backgroundColor,
      position: asBackground ? 'fixed' : 'absolute',
      top: 0,
      left: 0,
      zIndex: asBackground ? 0 : 1,
    }

    // WebGL unavailable on this device/browser — render a plain background so the
    // page still looks intentional instead of crashing with repeated retries.
    if (!webglAvailable) {
      const el = (
        <div
          className={asBackground ? 'fixed-viewport-layer' : undefined}
          style={overlayStyle}
          aria-hidden
        />
      )
      return asBackground ? createPortal(el, document.body) : el
    }

    // Recovery attempts exhausted (or context creation failed) — quiet panel with
    // a working retry: reset the attempt budget and remount the Canvas.
    const failedPanel = (
      <div
        style={{
          ...overlayStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: backgroundColor === '#000' ? 'white' : '#2c2c2c',
          fontSize: '18px',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: 0 }}>{t('scene.unavailable')}</p>
          <button
            onClick={handleRetry}
            style={{
              marginTop: '1rem',
              padding: '0.5rem 1rem',
              background: 'rgba(255,255,255,0.1)',
              border: 'var(--stroke)',
              borderRadius: '4px',
              color: 'inherit',
              cursor: 'pointer',
            }}
          >
            {t('scene.retry')}
          </button>
        </div>
      </div>
    )

    if (failed) {
      return asBackground ? createPortal(failedPanel, document.body) : failedPanel
    }

    const content = (
      <CanvasErrorBoundary
        key={canvasKey}
        fallback={asBackground ? createPortal(failedPanel, document.body) : failedPanel}
      >
        <Canvas
          camera={{ position: cameraPosition, fov }}
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          performance={{ min: 0.5 }}
          frameloop={trackScroll && idle ? 'never' : 'always'}
          gl={getRendererOptions(isMobile)}
          className={asBackground ? 'fixed-viewport-layer' : undefined}
          // Decorative: keeps the canvas out of the landmark structure.
          aria-hidden
          role="presentation"
          style={{
            position: asBackground ? 'fixed' : 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: asBackground ? undefined : '100dvh',
            zIndex: asBackground ? 0 : 1,
            pointerEvents: asBackground ? 'none' : 'auto',
          }}
          onPointerMissed={() => {}}
          onCreated={({ gl }) => {
            // Consistent colour space across Chromium and Safari
            gl.outputColorSpace = THREE.SRGBColorSpace

            const canvas = gl.domElement
            // three.js's own contextlost handler preventDefault()s, signalling
            // the browser to attempt restoration. We only escalate if it doesn't.
            canvas.addEventListener(
              'webglcontextlost',
              () => {
                if (stableTimerRef.current !== null) {
                  window.clearTimeout(stableTimerRef.current)
                  stableTimerRef.current = null
                }
                restoreTimerRef.current = window.setTimeout(() => {
                  if (attemptsRef.current < MAX_RESTORE_ATTEMPTS) {
                    attemptsRef.current += 1
                    setCanvasKey(k => k + 1)
                  } else {
                    setFailed(true)
                  }
                }, RESTORE_TIMEOUT_MS)
              },
              { passive: true },
            )
            canvas.addEventListener(
              'webglcontextrestored',
              () => {
                if (restoreTimerRef.current !== null) {
                  window.clearTimeout(restoreTimerRef.current)
                  restoreTimerRef.current = null
                }
                gl.resetState?.()
                startStableTimer()
              },
              { passive: true },
            )

            startStableTimer()
          }}
        >
          {/* Set scene background color */}
          <color attach="background" args={[backgroundColor]} />
          <AdaptiveDpr />
          <ScrollContext.Provider value={scrollValue}>
            {trackScroll && <ScrollCameraController />}
            {children}
          </ScrollContext.Provider>
          {enableZoom && (
            <Suspense fallback={null}>
              <OrbitControls
                enableZoom={true}
                enableDamping={true}
                dampingFactor={0.05}
                enablePan={false}
                enableRotate={true}
                makeDefault={false}
                touches={{
                  ONE: 1,
                  TWO: 2,
                }}
              />
            </Suspense>
          )}
        </Canvas>
      </CanvasErrorBoundary>
    )

    if (asBackground) {
      return createPortal(content, document.body)
    }

    return content
  },
)

ThreeScene.displayName = 'ThreeScene'

// Component to handle camera zoom out based on scroll
const ScrollCameraController = memo(() => {
  const { camera } = useThree()
  const { progressRef } = useScroll()
  const initialZRef = useRef<number | null>(null)
  const prevScrollProgressRef = useRef<number>(0)
  const easedProgressRef = useRef<number>(0)
  const initialFovRef = useRef<number | null>(null)

  // Store initial camera Z position and FOV on first frame
  useEffect(() => {
    if (initialZRef.current === null) {
      initialZRef.current = camera.position.z
    }
    if (initialFovRef.current === null && 'fov' in camera && typeof camera.fov === 'number') {
      initialFovRef.current = camera.fov
    }
  }, [camera])

  // Final camera position (far away - making sphere look small and distant)
  const finalZ = 200

  useFrame(() => {
    const scrollProgress = progressRef.current

    // Initialize refs if needed
    if (initialZRef.current === null) {
      initialZRef.current = camera.position.z
    }
    if (initialFovRef.current === null && 'fov' in camera && typeof camera.fov === 'number') {
      initialFovRef.current = camera.fov
    }

    // Early return if scroll hasn't changed and we're at initial position
    if (
      scrollProgress === prevScrollProgressRef.current &&
      scrollProgress === 0 &&
      camera.position.z === initialZRef.current
    ) {
      return
    }

    // Only recalculate eased progress if scroll changed
    if (scrollProgress !== prevScrollProgressRef.current) {
      // Smoothly interpolate camera Z position based on scroll progress
      // Using easeOutCubic for smooth deceleration
      easedProgressRef.current = 1 - Math.pow(1 - scrollProgress, 3)
      prevScrollProgressRef.current = scrollProgress
    }

    const initialZ = initialZRef.current
    const easedProgress = easedProgressRef.current

    // Update camera position
    camera.position.z = initialZ + (finalZ - initialZ) * easedProgress

    // Optionally adjust FOV to make it feel more distant
    if ('fov' in camera && typeof camera.fov === 'number' && initialFovRef.current !== null) {
      // Slightly reduce FOV as we zoom out for a more telephoto/distant feel
      const initialFov = initialFovRef.current
      camera.fov = initialFov - easedProgress * 25 // From initial to 35 degrees
      camera.updateProjectionMatrix()
    }
  })

  return null
})

ScrollCameraController.displayName = 'ScrollCameraController'

export default ThreeScene
