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
// PaoloSfera fades its planes out between progress 0.05 and 0.15, so past
// 0.18 the loop was drawing an invisible sphere on every frame through the
// whole "three sides" section. The exit sits just above the end of the fade:
// scrolling back up, rendering resumes before any plane becomes visible again.
const IDLE_ENTER = 0.18
const IDLE_EXIT = 0.155

/* How fast the drawn progress catches up with the scroll position, per second
   (exponential damping, so a 120Hz and a 60Hz screen converge alike). The scene
   used to read scrollY directly: a mouse wheel scrolls ~100px per notch in a
   single frame, which moved the camera by ~11 units of z at once, so the sphere
   shrank in visible steps instead of gliding. At 8 a notch settles in ~0.3s. */
const SCROLL_DAMPING = 8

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

    // Scroll progress lives in refs so scrolling never re-renders the Canvas
    // tree. `targetRef` is where the page is; `progressRef` is the damped value
    // ScrollCameraController eases toward it each frame, and the one the scene
    // (camera, PaoloSfera) draws from.
    const targetRef = useRef(0)
    const progressRef = useRef(0)
    const scrollValue = useMemo(() => ({ progressRef }), [])
    // The only scroll-driven state: pause the render loop once the sphere has
    // fully faded out (saves GPU/battery on the long Home scroll).
    const [idle, setIdle] = useState(false)
    const idleRef = useRef(false)

    useEffect(() => {
      if (!trackScroll) return

      const readProgress = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop
        const docHeight = document.documentElement.scrollHeight - window.innerHeight
        return docHeight > 0 ? scrollTop / docHeight : 0
      }

      // Entering idle waits for the damped value (onSettled below), otherwise a
      // fast flick would freeze the loop on a half faded sphere. Leaving it is
      // immediate: the loop has to be running before the sphere reappears.
      const handleScroll = () => {
        const progress = readProgress()
        targetRef.current = progress
        if (idleRef.current && progress < IDLE_EXIT) {
          idleRef.current = false
          setIdle(false)
        }
      }

      window.addEventListener('scroll', handleScroll, { passive: true })
      // A page opened (or restored) mid scroll starts where it is, without
      // easing in from the top.
      handleScroll()
      progressRef.current = targetRef.current

      return () => window.removeEventListener('scroll', handleScroll)
    }, [trackScroll])

    const handleSettled = useCallback(() => {
      if (!idleRef.current && targetRef.current > IDLE_ENTER) {
        idleRef.current = true
        setIdle(true)
      }
    }, [])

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
      // As a background it fills the sticky stage (SphereBackground.css);
      // standalone it is a viewport-tall block of its own.
      height: asBackground ? '100%' : '100dvh',
      background: backgroundColor,
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: asBackground ? 0 : 1,
    }

    // WebGL unavailable on this device/browser — render a plain background so the
    // page still looks intentional instead of crashing with repeated retries.
    if (!webglAvailable) {
      return <div style={overlayStyle} aria-hidden />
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
          fontSize: 'var(--dt-typography-fontSize-lg)',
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
      return failedPanel
    }

    const content = (
      <CanvasErrorBoundary key={canvasKey} fallback={failedPanel}>
        <Canvas
          camera={{ position: cameraPosition, fov }}
          dpr={[1, 2]}
          performance={{ min: 0.5 }}
          frameloop={trackScroll && idle ? 'never' : 'always'}
          // As a background the canvas is transparent and draws only the
          // sphere; the page paints the cream underneath. An opaque canvas was
          // what Safari on iOS put in the strip behind its toolbar, in front of
          // the section scrolling under it, sticky or fixed alike: with nothing
          // opaque in the layer there is nothing for it to cover.
          gl={
            asBackground
              ? { ...getRendererOptions(isMobile), alpha: true }
              : getRendererOptions(isMobile)
          }
          // Decorative: keeps the canvas out of the landmark structure.
          aria-hidden
          role="presentation"
          // Never `fixed`: as a background the canvas fills the sticky stage
          // in SphereBackground and scrolls like content, which is what lets
          // it pass under the iOS toolbar instead of being extended over it.
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: asBackground ? '100%' : '100dvh',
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
          {!asBackground && <color attach="background" args={[backgroundColor]} />}
          <AdaptiveDpr />
          <ScrollContext.Provider value={scrollValue}>
            {trackScroll && (
              <ScrollCameraController targetRef={targetRef} onSettled={handleSettled} />
            )}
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

    return content
  },
)

ThreeScene.displayName = 'ThreeScene'

interface ScrollCameraControllerProps {
  /** Raw scroll progress, written by the scroll listener. */
  targetRef: React.MutableRefObject<number>
  /** Called once the damped progress has caught up past IDLE_ENTER. */
  onSettled: () => void
}

/* Eases the shared progress toward the scroll position, then zooms the camera
   out from it. Mounted before the scene's children, so its frame callback runs
   first and PaoloSfera reads this frame's value. */
const ScrollCameraController = memo(({ targetRef, onSettled }: ScrollCameraControllerProps) => {
  const { camera } = useThree()
  const { progressRef } = useScroll()
  const initialZRef = useRef<number | null>(null)
  const initialFovRef = useRef<number | null>(null)
  const lastProgressRef = useRef<number | null>(null)

  // Final camera position (far away - making sphere look small and distant)
  const finalZ = 200

  useFrame((_state, delta) => {
    if (initialZRef.current === null) {
      initialZRef.current = camera.position.z
    }
    if (initialFovRef.current === null && 'fov' in camera && typeof camera.fov === 'number') {
      initialFovRef.current = camera.fov
    }

    // Damp toward the scroll position; `delta` is clamped so a tab returning
    // from the background doesn't count as one huge step.
    const target = targetRef.current
    const gap = target - progressRef.current
    progressRef.current =
      Math.abs(gap) < 1e-4
        ? target
        : progressRef.current + gap * (1 - Math.exp(-SCROLL_DAMPING * Math.min(delta, 0.1)))

    const scrollProgress = progressRef.current
    if (scrollProgress > IDLE_ENTER) onSettled()
    if (scrollProgress === lastProgressRef.current) return
    lastProgressRef.current = scrollProgress

    // easeOutCubic: the zoom is fastest as the page starts moving.
    const easedProgress = 1 - Math.pow(1 - scrollProgress, 3)
    const initialZ = initialZRef.current
    camera.position.z = initialZ + (finalZ - initialZ) * easedProgress

    // Narrow the FOV as we zoom out for a more telephoto, distant feel
    if ('fov' in camera && typeof camera.fov === 'number' && initialFovRef.current !== null) {
      camera.fov = initialFovRef.current - easedProgress * 25
      camera.updateProjectionMatrix()
    }
  })

  return null
})

ScrollCameraController.displayName = 'ScrollCameraController'

export default ThreeScene
