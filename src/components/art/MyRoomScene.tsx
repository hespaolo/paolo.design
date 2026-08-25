import { memo, useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import gsap from 'gsap'
import Button from '../common/Button'
import FloatingActionBar from '../common/FloatingActionBar'
import type { FloatingAction } from '../common/FloatingActionBar'
import { createVideoPlane, disposeVideo, playVideo, pauseVideo } from '../../utils/video'
import TvControls from './TvControls'
import { useGyroLook } from './useGyroLook'
import orbsData from '../../data/orbs.json'
import { useI18n } from '../../i18n'
import { getRendererOptions } from '../../utils/webgl'
import {
  applyDefaultControlLimits,
  createOrbObjects,
  DEFAULT_CAMERA_POSITION,
  disposeSceneResources,
  getWebGLUnavailableMessage,
  isObjectVisible,
  isTapGesture,
  type OrbData,
  updateRendererViewport,
} from './myRoomSceneUtils'
import './MyRoomScene.css'

/** How far the focus point travels to reach a side wall. The arrows step to it,
 *  the motion sensor slides along it. */
const GYRO_PAN_DISTANCE = 2.5

// Cached loaders (created once, reused across component remounts)
let cachedGLTFLoader: GLTFLoader | null = null
let cachedDRACOLoader: DRACOLoader | null = null

const getLoaders = () => {
  if (!cachedDRACOLoader) {
    cachedDRACOLoader = new DRACOLoader()
    cachedDRACOLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/')
    cachedDRACOLoader.setDecoderConfig({ type: 'js' })
  }
  if (!cachedGLTFLoader) {
    cachedGLTFLoader = new GLTFLoader()
    cachedGLTFLoader.setDRACOLoader(cachedDRACOLoader)
  }
  return cachedGLTFLoader
}

// Create a lookup map for quick access by orb name
const orbsMap = new Map<string, OrbData>()
;(orbsData as OrbData[]).forEach(orb => {
  orbsMap.set(orb.name, orb)
  // Also add non-ORB version for backward compatibility
  const baseName = orb.name.replace('_ORB', '')
  orbsMap.set(baseName, orb)
})

const MyRoomScene = memo(() => {
  const { t } = useI18n()
  const artDebugEnabled =
    import.meta.env.DEV &&
    (() => {
      const params = new URLSearchParams(window.location.search)
      const queryEnabled = ['1', 'true', 'yes', 'on'].includes(
        (params.get('artDebug') ?? '').toLowerCase(),
      )
      const storageEnabled = ['1', 'true', 'yes', 'on'].includes(
        (localStorage.getItem('artDebugOrbs') ?? '').toLowerCase(),
      )
      return queryEnabled || storageEnabled
    })()
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [sceneClickable, setSceneClickable] = useState(false)
  const [isZoomedIn, setIsZoomedIn] = useState(false)
  const [cameraTilt, setCameraTilt] = useState(0) // -1: left, 0: center, 1: right
  const [clickedOrbName, setClickedOrbName] = useState<string | null>(null)
  const [isContextLost, setIsContextLost] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768)
  // Phone as a look control. `panRef` is read by the render loop, so turning the
  // phone never goes through React; `isZoomedInRef` mirrors the state for the
  // same reason, since the loop closes over its first render.
  const { state: gyroState, panRef: gyroPanRef } = useGyroLook(isMobile)
  const isZoomedInRef = useRef(false)

  const orbObjectsRef = useRef<THREE.Object3D[]>([])
  const nonOrbObjectsRef = useRef<THREE.Object3D[]>([])
  const clickableObjectsRef = useRef<THREE.Object3D[]>([])
  const animationFrameRef = useRef<number | undefined>(undefined)
  const gsapAnimationsRef = useRef<gsap.core.Tween[]>([])
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null)
  const modelRef = useRef<THREE.Group | null>(null)
  const videoPlaneRef = useRef<THREE.Mesh | null>(null)

  // Cached raycaster and mouse vector for click handling (avoid GC pressure)
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster())
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2())
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null)
  const touchStartedOnOrbRef = useRef(false)
  const lastTouchInteractionAtRef = useRef(0)
  const isTransitioningRef = useRef(false)
  // Which kind of camera move is running, so a zoom-in can be interrupted by "go back".
  const transitionKindRef = useRef<'in' | 'out' | null>(null)

  const getOrbNameFromObject = (object: THREE.Object3D | null): string | null => {
    let current: THREE.Object3D | null = object
    while (current) {
      if (current.name && orbsMap.has(current.name)) {
        return current.name
      }
      current = current.parent
    }
    return null
  }

  const setRayFromClientPosition = (clientX: number, clientY: number) => {
    if (!cameraRef.current || !rendererRef.current) return false

    const rect = rendererRef.current.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return false

    const x = (clientX - rect.left) / rect.width
    const y = (clientY - rect.top) / rect.height

    mouseRef.current.x = x * 2 - 1
    mouseRef.current.y = -(y * 2 - 1)
    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current)
    return true
  }

  const getIntersectionsAtClientPosition = (clientX: number, clientY: number) => {
    const canRaycast = setRayFromClientPosition(clientX, clientY)
    if (!canRaycast) return []
    return raycasterRef.current
      .intersectObjects(clickableObjectsRef.current, true)
      .filter(intersection => isObjectVisible(intersection.object))
  }

  const debugArt = (event: string, payload: Record<string, unknown> = {}) => {
    if (!artDebugEnabled) return
    console.info('[ArtDebug]', event, {
      ts: new Date().toISOString(),
      route: window.location.pathname + window.location.search,
      ...payload,
    })
  }

  const clearActiveTimeline = () => {
    if (!activeTimelineRef.current) return
    activeTimelineRef.current.kill()
    activeTimelineRef.current = null
    isTransitioningRef.current = false
    transitionKindRef.current = null
  }

  useEffect(() => {
    if (artDebugEnabled) {
      console.info('[ArtDebug]', 'debug_enabled', {
        ts: new Date().toISOString(),
        route: window.location.pathname + window.location.search,
        hint: "Disable with localStorage.removeItem('artDebugOrbs') and remove ?artDebug=1",
      })
    }
  }, [artDebugEnabled])

  useEffect(() => {
    if (!containerRef.current) return
    const containerElement = containerRef.current

    // Scene setup
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x000000) // Dark background from design tokens
    sceneRef.current = scene

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    )
    camera.position.set(
      DEFAULT_CAMERA_POSITION.x,
      DEFAULT_CAMERA_POSITION.y,
      DEFAULT_CAMERA_POSITION.z,
    )
    cameraRef.current = camera

    let renderer: THREE.WebGLRenderer

    try {
      const isMobileNow = window.innerWidth <= 768
      renderer = new THREE.WebGLRenderer(
        getRendererOptions(isMobileNow) as ConstructorParameters<typeof THREE.WebGLRenderer>[0],
      )
      // Consistent colour space across Chromium and Safari (same as ThreeScene onCreated)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      updateRendererViewport(renderer, camera, window.innerWidth, window.innerHeight)
      containerElement.appendChild(renderer.domElement)
      rendererRef.current = renderer
      setError(null)
    } catch (error) {
      setLoading(false)
      setSceneClickable(false)
      setError(getWebGLUnavailableMessage(error))
      sceneRef.current = null
      cameraRef.current = null
      rendererRef.current = null
      return
    }

    // Handle WebGL context loss
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      setIsContextLost(true)

      // Stop animation loop
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = undefined
      }
    }

    const handleContextRestored = () => {
      setIsContextLost(false)

      // Reinitialize the scene
      // The useEffect will run again when the component re-renders
      // For now, we'll just restart the animation loop
      if (renderer && scene && camera) {
        const animate = () => {
          animationFrameRef.current = requestAnimationFrame(animate)
          if (controlsRef.current) {
            controlsRef.current.update()
          }
          renderer.render(scene, camera)
        }
        animate()
      }
    }

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, { passive: false })
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, {
      passive: true,
    })

    // Controls setup
    const controls = new OrbitControls(camera, renderer.domElement)
    applyDefaultControlLimits(controls)
    controlsRef.current = controls

    // Create orbs
    createOrbs(scene)

    // Load model
    loadModel(scene)

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate)
      // The phone pans the focus point over the same span the arrows step through,
      // eased towards the reading instead of snapped onto it: the sensor is noisy
      // enough that following it frame for frame reads as a tremor.
      const pan = gyroPanRef.current
      if (pan !== null && !isZoomedInRef.current && controls.enabled) {
        controls.target.x += (pan * GYRO_PAN_DISTANCE - controls.target.x) * 0.08
      }
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // Handle resize
    const handleResize = () => {
      if (!camera || !renderer) return
      updateRendererViewport(renderer, camera, window.innerWidth, window.innerHeight)
      // Update mobile state
      setIsMobile(window.innerWidth <= 768)
    }
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)

      // Remove context loss listeners
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored)
      }

      // Cancel animation frame
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }

      // Kill all GSAP animations
      gsapAnimationsRef.current.forEach(animation => {
        animation.kill()
      })
      gsapAnimationsRef.current = []
      clearActiveTimeline()

      if (sceneRef.current) {
        disposeSceneResources(sceneRef.current)
      }

      // Dispose video element
      disposeVideo()

      // Dispose controls
      if (controlsRef.current) {
        controlsRef.current.dispose()
      }

      // Remove renderer DOM element
      if (containerElement && renderer.domElement) {
        try {
          containerElement.removeChild(renderer.domElement)
        } catch {
          // Element may have already been removed
        }
      }

      // Dispose renderer (this also disposes the WebGL context)
      renderer.dispose()

      // Clear refs
      sceneRef.current = null
      cameraRef.current = null
      rendererRef.current = null
      controlsRef.current = null
      modelRef.current = null
      videoPlaneRef.current = null
      orbObjectsRef.current = []
      nonOrbObjectsRef.current = []
      clickableObjectsRef.current = []
    }
  }, [gyroPanRef])

  const createOrbs = (scene: THREE.Scene) => {
    createOrbObjects(scene, orbsData as OrbData[], orbObjectsRef.current, gsapAnimationsRef.current)
  }

  const loadModel = async (scene: THREE.Scene) => {
    const loader = getLoaders()

    try {
      const gltf = await loader.loadAsync('/room/LivingFastDRACO.glb', progress => {
        if (progress.lengthComputable) {
          const percentComplete = (progress.loaded / progress.total) * 100
          setLoadingProgress(Math.round(percentComplete))
        }
      })

      const model = gltf.scene
      model.rotation.y = -Math.PI / 2
      scene.add(model)
      modelRef.current = model

      // Categorize objects
      model.traverse((child: THREE.Object3D) => {
        if ((child as THREE.Mesh).isMesh) {
          if (orbsMap.has(child.name)) {
            nonOrbObjectsRef.current.push(child)
          }
        }
      })

      // Add video plane
      const videoPlane = createVideoPlane()
      scene.add(videoPlane)
      videoPlaneRef.current = videoPlane

      // Show orbs now that model is loaded
      orbObjectsRef.current.forEach(orb => {
        orb.visible = true
      })
      scene.traverse(obj => {
        if (obj instanceof THREE.PointLight && orbsMap.has(obj.name)) {
          obj.visible = true
        }
      })

      setLoading(false)
      setSceneClickable(true)
      setError(null) // Clear any previous errors

      // Show tutorial text
      setShowTutorial(true)
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? `Failed to load 3D model: ${error.message}`
          : 'Failed to load 3D model. Please refresh the page.'
      setError(errorMessage)
      setLoading(false)
    }
  }

  // Update clickable objects when zoom state changes
  useEffect(() => {
    isZoomedInRef.current = isZoomedIn
  }, [isZoomedIn])

  useEffect(() => {
    if (isZoomedIn) {
      clickableObjectsRef.current = [...orbObjectsRef.current]
    } else {
      clickableObjectsRef.current = [...orbObjectsRef.current, ...nonOrbObjectsRef.current]
    }
  }, [isZoomedIn])

  const handleInteraction = (clientX: number, clientY: number) => {
    if (!sceneClickable || !cameraRef.current || !controlsRef.current) {
      debugArt('interaction_skipped', {
        clientX,
        clientY,
        sceneClickable,
        hasCamera: Boolean(cameraRef.current),
        hasControls: Boolean(controlsRef.current),
      })
      return
    }
    if (isTransitioningRef.current) {
      debugArt('interaction_skipped_transitioning', { clientX, clientY })
      return
    }

    const intersects = getIntersectionsAtClientPosition(clientX, clientY)
    debugArt('interaction_raycast', {
      clientX,
      clientY,
      intersectsCount: intersects.length,
      firstHitName: intersects[0]?.object?.name ?? null,
      hitNames: intersects.slice(0, 8).map(i => i.object.name || '(unnamed)'),
    })

    if (intersects.length > 0) {
      // Prioritize orb-like hits (including child mesh hits resolved through parent chain)
      const orbHit = intersects.find(intersection => getOrbNameFromObject(intersection.object))
      const targetObject = orbHit?.object ?? intersects[0].object
      debugArt('interaction_target_resolved', {
        targetObjectName: targetObject.name || '(unnamed)',
        resolvedOrbName: getOrbNameFromObject(targetObject),
      })
      handleObjectClick(targetObject)
    } else {
      debugArt('interaction_no_hit', { clientX, clientY })
    }
  }

  const handleClick = (event: React.MouseEvent) => {
    const sinceTouchMs = Date.now() - lastTouchInteractionAtRef.current
    if (sinceTouchMs >= 0 && sinceTouchMs < 650) {
      debugArt('click_suppressed_after_touch', { sinceTouchMs })
      return
    }
    handleInteraction(event.clientX, event.clientY)
  }

  const handleTouchStart = (event: React.TouchEvent) => {
    // Track touch start position and time to detect taps vs drags
    if (event.touches.length === 1 && sceneClickable && cameraRef.current) {
      const touch = event.touches[0]

      // Check if touch starts on an orb - if so, we want to prioritize tap detection
      const intersects = getIntersectionsAtClientPosition(touch.clientX, touch.clientY)
      const isOnOrb = intersects.some(intersection => getOrbNameFromObject(intersection.object))
      debugArt('touch_start', {
        clientX: touch.clientX,
        clientY: touch.clientY,
        intersectsCount: intersects.length,
        startedOnOrb: isOnOrb,
      })

      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      }
      touchStartedOnOrbRef.current = isOnOrb

      // Disable rotate only while the touch is active on an orb.
      if (isOnOrb && controlsRef.current) {
        controlsRef.current.enableRotate = false
      }
    }
  }

  const handleTouchEnd = (event: React.TouchEvent) => {
    // Only handle single touch to avoid conflicts with OrbitControls two-finger gestures
    if (event.touches.length === 0 && event.changedTouches.length === 1 && touchStartRef.current) {
      const touch = event.changedTouches[0]
      const touchStart = touchStartRef.current
      const maxTapDistance = isMobile ? 24 : 12
      const maxTapDuration = isMobile ? 500 : 350

      const tapDetected = isTapGesture(
        touchStart,
        { x: touch.clientX, y: touch.clientY },
        maxTapDistance,
        maxTapDuration,
      )
      debugArt('touch_end', {
        clientX: touch.clientX,
        clientY: touch.clientY,
        startX: touchStart.x,
        startY: touchStart.y,
        elapsedMs: Date.now() - touchStart.time,
        tapDetected,
        maxTapDistance,
        maxTapDuration,
      })

      if (tapDetected) {
        lastTouchInteractionAtRef.current = Date.now()
        handleInteraction(touch.clientX, touch.clientY)
      }

      // Re-enable rotation if it was disabled
      if (touchStartedOnOrbRef.current && controlsRef.current && !isZoomedIn) {
        controlsRef.current.enableRotate = true
      }

      touchStartRef.current = null
      touchStartedOnOrbRef.current = false
    }
  }

  const handleTouchCancel = () => {
    debugArt('touch_cancel', {})
    if (touchStartedOnOrbRef.current && controlsRef.current && !isZoomedIn) {
      controlsRef.current.enableRotate = true
    }
    touchStartRef.current = null
    touchStartedOnOrbRef.current = false
  }

  const handleObjectClick = (clickedObject: THREE.Object3D) => {
    const orbName = getOrbNameFromObject(clickedObject)
    const orbData = orbName ? orbsMap.get(orbName) : undefined
    debugArt('object_click_attempt', {
      clickedObjectName: clickedObject.name || '(unnamed)',
      resolvedOrbName: orbName,
      hasOrbData: Boolean(orbData),
      hasControls: Boolean(controlsRef.current),
      hasCamera: Boolean(cameraRef.current),
    })
    if (!orbData || !controlsRef.current || !cameraRef.current) return
    if (isTransitioningRef.current) {
      debugArt('object_click_ignored_transitioning', { orbName })
      return
    }
    if (isZoomedIn && clickedOrbName === orbName) {
      debugArt('object_click_ignored_same_orb', { orbName })
      return
    }

    const controls = controlsRef.current
    const camera = cameraRef.current
    const coords = orbData.camera

    // Restore previous orb if switching between orbs while zoomed in
    if (clickedOrbName && clickedOrbName !== orbName) {
      const previousOrb = orbObjectsRef.current.find(o => o.name === clickedOrbName)
      if (previousOrb) previousOrb.visible = true

      // Pause video if switching away from TV
      const previousOrbData = orbsMap.get(clickedOrbName)
      if (previousOrbData?.id === 'tv') {
        pauseVideo()
      }
    }

    // Reset angle limits
    controls.minPolarAngle = 0
    controls.maxPolarAngle = Math.PI
    controls.minAzimuthAngle = -Infinity
    controls.maxAzimuthAngle = Infinity

    clearActiveTimeline()
    const timeline = gsap.timeline({
      onStart: () => {
        isTransitioningRef.current = true
        transitionKindRef.current = 'in'
        controls.enableRotate = false
        controls.enablePan = false
        setIsZoomedIn(true)
        setClickedOrbName(orbName)
      },
      onComplete: () => {
        isTransitioningRef.current = false
        transitionKindRef.current = null
        activeTimelineRef.current = null
        controls.enableRotate = true
        if (coords.polar) {
          controls.minPolarAngle = coords.polar.min
          controls.maxPolarAngle = coords.polar.max
        }
        if (coords.azimuth) {
          controls.minAzimuthAngle = coords.azimuth.min
          controls.maxAzimuthAngle = coords.azimuth.max
        }
        // Hide orb after zoom-in completes
        const orb = orbObjectsRef.current.find(o => o.name === orbName)
        if (orb) orb.visible = false

        // Play video when TV orb is clicked
        if (orbData.id === 'tv') {
          playVideo()
        }
      },
      onInterrupt: () => {
        isTransitioningRef.current = false
        transitionKindRef.current = null
        activeTimelineRef.current = null
      },
    })
    activeTimelineRef.current = timeline

    timeline.to(controls.target, {
      duration: 3,
      x: coords.origin.x,
      y: coords.origin.y,
      z: coords.origin.z,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.update()
      },
    })

    timeline.to(
      camera.position,
      {
        duration: 3,
        x: coords.target.x,
        y: coords.target.y,
        z: coords.target.z,
        ease: 'power2.inOut',
        onUpdate: () => {
          controls.update()
        },
      },
      '-=3',
    )
  }

  const returnToOriginalView = () => {
    if (!controlsRef.current || !cameraRef.current) return
    // A zoom-in in progress is interrupted below; only an in-flight return is a no-op.
    if (isTransitioningRef.current && transitionKindRef.current === 'out') {
      debugArt('go_back_ignored_returning', {})
      return
    }

    const controls = controlsRef.current
    const camera = cameraRef.current
    const clickedOrb = clickedOrbName // Capture before clearing

    // Pause video if coming back from TV
    const orbData = clickedOrb ? orbsMap.get(clickedOrb) : null
    if (orbData?.id === 'tv') {
      pauseVideo()
    }

    clearActiveTimeline()
    const timeline = gsap.timeline({
      onStart: () => {
        isTransitioningRef.current = true
        transitionKindRef.current = 'out'
        setIsZoomedIn(false)
        setCameraTilt(0) // Reset tilt to center
        controls.minAzimuthAngle = -Math.PI / 12.5
        controls.maxAzimuthAngle = Math.PI / 12.5
        controls.enableRotate = false
      },
      onComplete: () => {
        isTransitioningRef.current = false
        transitionKindRef.current = null
        activeTimelineRef.current = null
        // Restore every room default: the orb view widened the polar limits and an
        // interrupted zoom-in would otherwise leave them (and rotation) as they were.
        // Applied on complete, not on start, so update() cannot clamp the camera
        // mid-flight and make the return jump.
        applyDefaultControlLimits(controls)
        controls.enableRotate = true
        // Show orb again after zoom-out completes
        if (clickedOrb) {
          const orb = orbObjectsRef.current.find(o => o.name === clickedOrb)
          if (orb) orb.visible = true
        }
        setClickedOrbName(null)
      },
      onInterrupt: () => {
        isTransitioningRef.current = false
        transitionKindRef.current = null
        activeTimelineRef.current = null
        controls.enableRotate = true
      },
    })
    activeTimelineRef.current = timeline

    timeline.to(controls.target, {
      duration: 2,
      x: 0,
      y: 0,
      z: 0,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.update()
      },
    })

    timeline.to(
      camera.position,
      {
        duration: 2,
        x: DEFAULT_CAMERA_POSITION.x,
        y: DEFAULT_CAMERA_POSITION.y,
        z: DEFAULT_CAMERA_POSITION.z,
        ease: 'power2.inOut',
        onUpdate: () => {
          controls.update()
        },
      },
      '-=2',
    )
  }

  const tiltCamera = (direction: 'left' | 'right') => {
    if (!controlsRef.current || !cameraRef.current || isZoomedIn) return

    const controls = controlsRef.current

    let newTilt = cameraTilt
    if (direction === 'left') {
      newTilt = Math.max(-1, cameraTilt - 1)
    } else {
      newTilt = Math.min(1, cameraTilt + 1)
    }

    if (newTilt === cameraTilt) return // Already at limit

    setCameraTilt(newTilt)

    // Move the focus point (target) left or right
    const targetX = newTilt * GYRO_PAN_DISTANCE

    // Disable controls during animation to prevent wobbling
    controls.enabled = false

    gsap.to(controls.target, {
      duration: 0.8,
      x: targetX,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.update()
      },
      onComplete: () => {
        controls.enabled = true // Re-enable after animation
      },
    })
  }

  const zoomedOrb = isZoomedIn && clickedOrbName ? orbsMap.get(clickedOrbName) : undefined

  const artActions: FloatingAction[] = zoomedOrb
    ? [
        {
          id: 'art-back',
          label: t('art.go_back'),
          ariaLabel: t('aria.go_back'),
          onClick: returnToOriginalView,
          icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 18L12 6M12 18L6 12M12 18L18 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ),
        },
        {
          id: `art-orb-${zoomedOrb.id}`,
          label: zoomedOrb.button.text,
          ariaLabel: `${zoomedOrb.button.text} for ${zoomedOrb.id}`,
          tone: 'primary',
          onClick: () => {
            if (zoomedOrb.button.download) {
              const link = document.createElement('a')
              link.href = zoomedOrb.button.link
              link.download = ''
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
            } else if (zoomedOrb.button.external) {
              window.open(zoomedOrb.button.link, '_blank', 'noopener,noreferrer')
            } else {
              window.location.href = zoomedOrb.button.link
            }
          },
          icon: zoomedOrb.button.download ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3V16M12 16L7 11M12 16L17 11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M3 20H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : zoomedOrb.button.external ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M18 13V19C18 20.1046 17.1046 21 16 21H5C3.89543 21 3 20.1046 3 19V8C3 6.89543 3.89543 6 5 6H11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 3H21V9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10 14L21 3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : undefined,
        },
      ]
    : isMobile && gyroState !== 'active'
      ? [
          // Touch-only, and only while the phone is not doing the looking: on
          // desktop you orbit by dragging, and with the sensor on the arrows would
          // fight it for the same focus point.
          {
            id: 'tilt-left',
            label: t('aria.tilt_left'),
            iconOnly: true,
            disabled: cameraTilt === -1,
            onClick: () => tiltCamera('left'),
            icon: <img src="/icons-art/left-arrow.svg" alt="" aria-hidden="true" />,
          },
          {
            id: 'tilt-right',
            label: t('aria.tilt_right'),
            iconOnly: true,
            disabled: cameraTilt === 1,
            onClick: () => tiltCamera('right'),
            icon: <img src="/icons-art/right-arrow.svg" alt="" aria-hidden="true" />,
          },
        ]
      : []

  return (
    <div className="my-room-scene">
      <div
        ref={containerRef}
        className="scene-container"
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      />

      {/* Gradient overlay */}
      <div className="gradient-overlay" />

      {/* Tutorial text */}
      {showTutorial && !isZoomedIn && (
        <div className="art-tutorial-wrapper">
          <div className="art-tutorial-text">{t('art.tutorial_hint')}</div>
        </div>
      )}

      {loading && !error && (
        <div className="art-loader">
          <div className="art-loader-text">{t('art.loading')}</div>
          <div className="art-loader-bar">
            <div className="art-loader-bar-fill" style={{ width: `${loadingProgress}%` }} />
          </div>
        </div>
      )}

      {error && (
        <div className="art-error-overlay">
          <div className="art-error-content">
            <h2 className="art-error-title">
              {error.includes('3D graphics are not available')
                ? 'WebGL Unavailable'
                : 'Loading Error'}
            </h2>
            <p className="art-error-message">{error}</p>
            <Button
              variant="outline-light"
              size="sm"
              onClick={() => {
                setError(null)
                setLoading(true)
                setLoadingProgress(0)
                if (sceneRef.current) {
                  loadModel(sceneRef.current)
                } else {
                  window.location.reload()
                }
              }}
            >
              {sceneRef.current ? 'Retry' : t('art.reload_page')}
            </Button>
          </div>
        </div>
      )}

      {isContextLost && (
        <div className="art-error-overlay">
          <div className="art-error-content">
            <div className="art-error-spinner" />
            <h2 className="art-error-title">WebGL Context Lost</h2>
            <p className="art-error-message">
              The 3D graphics context was lost. The scene will automatically restore when the
              browser recovers.
            </p>
            <p className="art-error-hint">
              This can happen due to GPU driver issues, system sleep, or too many WebGL contexts.
            </p>
            <Button variant="outline-light" size="sm" onClick={() => window.location.reload()}>
              {t('art.reload_page')}
            </Button>
          </div>
        </div>
      )}

      {/* One tray for both states: the tilt arrows while you are looking around,
          the orb's own actions once you zoom in. Handing the same
          FloatingActionBar two different action lists is what makes the glass
          morph between them instead of one bar swapping for another. */}
      {/* TV playback controls: only while the TV orb is zoomed in, stacked on
          top of the tray so both stay reachable. */}
      {zoomedOrb?.id === 'tv' && <TvControls />}

      <FloatingActionBar actions={artActions} className="art-fab" ariaLabel={t('art.go_back')} />
    </div>
  )
})

MyRoomScene.displayName = 'MyRoomScene'

export default MyRoomScene
