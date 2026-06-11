import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useScroll } from '../../contexts/ScrollContext'

interface PlaneUserData {
  fade: 'in' | 'out'
  fadeStart: number
  fadeDuration: number
  deathAt: number
}

interface PaoloSferaProps {
  imageSrc: string
  radius?: number
  planeWidth?: number
  planeHeight?: number
  minPlanes?: number
  minDistance?: number
  fadeDurationMs?: number
  lifetimeMsRange?: [number, number]
  rotationSpeed?: number
}

// Stable default to prevent re-renders
const DEFAULT_LIFETIME_RANGE: [number, number] = [3000, 6000]

export default function PaoloSfera({
  imageSrc,
  radius = 10,
  planeWidth = 2,
  planeHeight = 3,
  minPlanes = 15,
  minDistance = 2,
  fadeDurationMs = 1000,
  lifetimeMsRange = DEFAULT_LIFETIME_RANGE,
  rotationSpeed = 0.005
}: PaoloSferaProps) {
  const groupRef = useRef<THREE.Group>(null)
  const activePlanes = useRef<THREE.Mesh[]>([])
  const [textureOk, setTextureOk] = useState<boolean>(true)
  const { progressRef, choreoRef } = useScroll()
  // Normalized pointer position for the parallax drift (fine pointers only).
  const pointerRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader()
    const tex = loader.load(
      imageSrc,
      () => setTextureOk(true),
      undefined,
      (_err) => {
        setTextureOk(false)
      }
    )
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [imageSrc])

  const baseMaterial = useMemo(() => {
    const common = { transparent: true, side: THREE.DoubleSide, opacity: 0 } as const
    return textureOk
      ? new THREE.MeshBasicMaterial({ map: texture, ...common })
      : new THREE.MeshBasicMaterial({ color: 0xff6699, ...common })
  }, [texture, textureOk])

  // Shared geometry for all planes - major perf win
  const planeGeometry = useMemo(() => {
    return new THREE.PlaneGeometry(planeWidth, planeHeight)
  }, [planeWidth, planeHeight])

  const sphere = useMemo(() => {
    const geom = new THREE.SphereGeometry(radius, 32, 32)
    const mat = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0 })
    return new THREE.Mesh(geom, mat)
  }, [radius])

  const { camera } = useThree()

  // Add base sphere once
  useEffect(() => {
    if (!groupRef.current) return
    groupRef.current.add(sphere)
    camera.position.z = Math.max(15, radius + 5)
    return () => {
      groupRef.current?.remove(sphere)
      sphere.geometry.dispose()
      ;(sphere.material as THREE.Material).dispose()
    }
  }, [sphere, radius, camera])

  // Cleanup shared geometry on unmount
  useEffect(() => {
    return () => planeGeometry.dispose()
  }, [planeGeometry])

  const removePlane = useCallback((plane: THREE.Mesh) => {
    const idx = activePlanes.current.indexOf(plane)
    if (idx >= 0) activePlanes.current.splice(idx, 1)
    groupRef.current?.remove(plane)
    // Don't dispose geometry - it's shared
    ;(plane.material as THREE.Material).dispose()
  }, [])

  const repositionPlane = useCallback((plane: THREE.Mesh) => {
    if (!groupRef.current) return

    let placed = false
    let attempts = 0
    const maxAttempts = 100 // Prevent infinite loop

    while (!placed && attempts < maxAttempts) {
      attempts++
      const phi = Math.acos(-1 + 2 * Math.random())
      const theta = Math.random() * Math.PI * 2
      const x = radius * Math.sin(phi) * Math.cos(theta)
      const y = radius * Math.cos(phi)
      const z = radius * Math.sin(phi) * Math.sin(theta)

      plane.position.set(x, y, z)
      plane.lookAt(0, 0, 0)

      placed = activePlanes.current.every(p => p === plane || plane.position.distanceTo(p.position) >= minDistance)
    }
  }, [radius, minDistance])

  const addPlane = useCallback((now: number) => {
    if (!groupRef.current) return

    let plane: THREE.Mesh | null = null
    let isValid = false
    let attempts = 0
    const maxAttempts = 100 // Prevent infinite loop

    while (!isValid && attempts < maxAttempts) {
      attempts++
      const phi = Math.acos(-1 + 2 * Math.random())
      const theta = Math.random() * Math.PI * 2
      const x = radius * Math.sin(phi) * Math.cos(theta)
      const y = radius * Math.cos(phi)
      const z = radius * Math.sin(phi) * Math.sin(theta)

      const mat = baseMaterial.clone()
      mat.opacity = 0
      plane = new THREE.Mesh(planeGeometry, mat) // Reuse shared geometry
      plane.position.set(x, y, z)
      plane.lookAt(0, 0, 0)

      isValid = activePlanes.current.every(p => plane!.position.distanceTo(p.position) >= minDistance)
    }

    if (plane) {
      const userData: PlaneUserData = {
        fade: 'in',
        fadeStart: now,
        fadeDuration: fadeDurationMs,
        deathAt: now + lifetimeMsRange[0] + Math.random() * (lifetimeMsRange[1] - lifetimeMsRange[0])
      }
      plane.userData = userData
      groupRef.current.add(plane)
      activePlanes.current.push(plane)
    }
  }, [radius, baseMaterial, planeGeometry, minDistance, fadeDurationMs, lifetimeMsRange])

  // Single unified animation loop via useFrame (removed duplicate RAF)
  useFrame(() => {
    if (!groupRef.current) return

    const scrollProgress = progressRef.current
    const now = performance.now()

    // Ensure minimum planes
    while (activePlanes.current.length < minPlanes) {
      addPlane(now)
    }

    // Base rotation
    groupRef.current.rotation.y += rotationSpeed

    // Scroll-based rotation and tilt
    groupRef.current.rotation.z = scrollProgress * Math.PI * 0.1
    groupRef.current.rotation.x = Math.sin(scrollProgress * Math.PI) * 0.2

    // Stage directions: GSAP choreography when active, legacy fade-out otherwise.
    const choreo = choreoRef.current
    let scrollOpacity: number
    if (choreo.active) {
      // Keep lateral offsets on screen for narrow viewports.
      const cam = camera as THREE.PerspectiveCamera
      const aspectScale = Math.min(1, (cam.aspect ?? 1.6) / 1.6)
      const pointer = pointerRef.current
      groupRef.current.position.x = choreo.x * aspectScale + pointer.x * 1.2
      groupRef.current.position.y = choreo.y - pointer.y * 0.8
      groupRef.current.scale.setScalar(choreo.scale)
      scrollOpacity = choreo.opacity
    } else {
      const fadeStart = 0.05
      const fadeEnd = 0.15
      const fadeProgress = Math.max(0, Math.min(1, (scrollProgress - fadeStart) / (fadeEnd - fadeStart)))
      scrollOpacity = 1 - fadeProgress
    }

    // Process planes - iterate with index to safely handle removals
    const planes = activePlanes.current
    for (let i = planes.length - 1; i >= 0; i--) {
      const plane = planes[i]
      const data = plane.userData as PlaneUserData
      const mat = plane.material as THREE.MeshBasicMaterial

      // Schedule fade out
      if (now >= data.deathAt && data.fade !== 'out') {
        data.fade = 'out'
        data.fadeStart = now
      }

      // Calculate lifecycle opacity
      const t = Math.min((now - data.fadeStart) / Math.max(1, data.fadeDuration), 1)
      const lifecycleOpacity = data.fade === 'in' ? t : 1 - t

      // Apply combined opacity
      mat.opacity = lifecycleOpacity * scrollOpacity

      // Handle fade-out completion
      if (data.fade === 'out' && t >= 1) {
        if (planes.length > minPlanes) {
          removePlane(plane)
        } else {
          // Recycle plane
          repositionPlane(plane)
          mat.opacity = 0
          data.fade = 'in'
          data.fadeStart = now
          data.deathAt = now + lifetimeMsRange[0] + Math.random() * (lifetimeMsRange[1] - lifetimeMsRange[0])
        }
      }
    }
  })

  return <group ref={groupRef} />
}
