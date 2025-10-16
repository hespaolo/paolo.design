import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useScroll } from '../contexts/ScrollContext'

interface PortraitSphereProps {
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

export default function PortraitSphere({
  imageSrc,
  radius = 10,
  planeWidth = 2,
  planeHeight = 3,
  minPlanes = 15,
  minDistance = 2,
  fadeDurationMs = 1000,
  lifetimeMsRange = [3000, 6000],
  rotationSpeed = 0.005
}: PortraitSphereProps) {
  const groupRef = useRef<THREE.Group>(null)
  const activePlanes = useRef<THREE.Mesh[]>([])
  const [textureOk, setTextureOk] = useState<boolean>(true)
  const { scrollProgress } = useScroll()

  useEffect(() => {
    console.log('[PortraitSphere] Scroll progress:', (scrollProgress * 100).toFixed(2) + '%')
  }, [scrollProgress])

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader()
    const tex = loader.load(
      imageSrc,
      () => {
        console.log('[PortraitSphere] texture loaded:', imageSrc)
        setTextureOk(true)
      },
      undefined,
      (err) => {
        console.error('[PortraitSphere] texture load failed:', imageSrc, err)
        setTextureOk(false)
      }
    )
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [imageSrc])

  const baseMaterial = useMemo(() => {
    const common = { transparent: true, side: THREE.DoubleSide, opacity: 0 } as const
    const m = textureOk
      ? new THREE.MeshBasicMaterial({ map: texture, ...common })
      : new THREE.MeshBasicMaterial({ color: 0xff6699, ...common })
    return m
  }, [texture, textureOk])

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

  function addPlane() {
    if (!groupRef.current) return

    let plane: THREE.Mesh | null = null
    let isValid = false

    while (!isValid) {
      const phi = Math.acos(-1 + 2 * Math.random())
      const theta = Math.random() * Math.PI * 2
      const x = radius * Math.sin(phi) * Math.cos(theta)
      const y = radius * Math.cos(phi)
      const z = radius * Math.sin(phi) * Math.sin(theta)

      const mat = baseMaterial.clone()
      mat.opacity = 0
      plane = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), mat)
      plane.position.set(x, y, z)
      plane.lookAt(0, 0, 0)

      isValid = activePlanes.current.every(p => plane!.position.distanceTo(p.position) >= (minDistance || 0))
    }

    if (plane) {
      // lifecycle metadata
      ;(plane as any).userData = {
        fade: 'in' as 'in' | 'out',
        fadeStart: performance.now(),
        fadeDuration: fadeDurationMs,
        deathAt: performance.now() + (lifetimeMsRange[0] + Math.random() * (lifetimeMsRange[1] - lifetimeMsRange[0]))
      }
      groupRef.current.add(plane)
      activePlanes.current.push(plane)
    }
  }

  function repositionPlane(plane: THREE.Mesh) {
    if (!groupRef.current) return

    let placed = false
    while (!placed) {
      const phi = Math.acos(-1 + 2 * Math.random())
      const theta = Math.random() * Math.PI * 2
      const x = radius * Math.sin(phi) * Math.cos(theta)
      const y = radius * Math.cos(phi)
      const z = radius * Math.sin(phi) * Math.sin(theta)

      plane.position.set(x, y, z)
      plane.lookAt(0, 0, 0)

      placed = activePlanes.current.every(p => p === plane || plane.position.distanceTo(p.position) >= (minDistance || 0))
    }
  }

  function removePlane(plane: THREE.Mesh) {
    const idx = activePlanes.current.indexOf(plane)
    if (idx >= 0) activePlanes.current.splice(idx, 1)
    groupRef.current?.remove(plane)
    ;(plane.geometry as THREE.BufferGeometry).dispose()
    ;((plane.material as THREE.Material)).dispose()
  }

  // Maintain plane count and lifecycle
  useEffect(() => {
    let rafId = 0

    function loop() {
      const now = performance.now()

      // ensure min planes
      while (activePlanes.current.length < minPlanes) addPlane()

      for (const plane of [...activePlanes.current]) {
        const data = (plane as any).userData as {
          fade: 'in' | 'out'
          fadeStart: number
          fadeDuration: number
          deathAt: number
        }

        // schedule fade out
        if (now >= data.deathAt && data.fade !== 'out') {
          data.fade = 'out'
          data.fadeStart = now
        }

        // apply fade
        const t = Math.min((now - data.fadeStart) / Math.max(1, data.fadeDuration), 1)
        const mat = plane.material as THREE.MeshBasicMaterial
        mat.opacity = data.fade === 'in' ? t : 1 - t

        // on full fade-out, either remove (if above min) or recycle by reappearing elsewhere
        if (data.fade === 'out' && t >= 1) {
          if (activePlanes.current.length > minPlanes) {
            removePlane(plane)
          } else {
            repositionPlane(plane)
            mat.opacity = 0
            data.fade = 'in'
            data.fadeStart = now
            data.deathAt = now + (lifetimeMsRange[0] + Math.random() * (lifetimeMsRange[1] - lifetimeMsRange[0]))
          }
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [minPlanes, fadeDurationMs, lifetimeMsRange, minDistance])

  // Continuous rotation + scroll-based rotation
  useFrame(() => {
    if (groupRef.current) {
      // Base rotation speed
      groupRef.current.rotation.y += rotationSpeed
      
      // Add scroll-based rotation and tilt (subtle effects)
      groupRef.current.rotation.z = scrollProgress * Math.PI * 0.1 // Subtle Z rotation based on scroll
      groupRef.current.rotation.x = Math.sin(scrollProgress * Math.PI) * 0.2 // Subtle tilt
    }
  })

  return <group ref={groupRef} />
}
