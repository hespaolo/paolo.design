import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import gsap from 'gsap'

export interface OrbData {
  id: string
  name: string
  position: { x: number; y: number; z: number }
  camera: {
    origin: { x: number; y: number; z: number }
    target: { x: number; y: number; z: number }
    polar: { min: number; max: number }
    azimuth: { min: number; max: number }
  }
  button: {
    text: string
    link: string
    download?: boolean
    external?: boolean
  }
}

export const DEFAULT_CAMERA_POSITION = { x: 0, y: 0, z: 6.5 }
export const MAX_RENDERER_PIXEL_RATIO = 2

export function getWebGLUnavailableMessage(error?: unknown) {
  const baseMessage =
    '3D graphics are not available in this browser or device right now. Check hardware acceleration or try another browser/device.'

  if (error instanceof Error && error.message) {
    return `${baseMessage} (${error.message})`
  }

  return baseMessage
}

export function applyDefaultControlLimits(controls: OrbitControls) {
  controls.enableDamping = true
  controls.enableZoom = false
  controls.enablePan = false
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  }
  controls.minPolarAngle = Math.PI / 2.2
  controls.maxPolarAngle = Math.PI / 1.99
  controls.minAzimuthAngle = -Math.PI / 12.5
  controls.maxAzimuthAngle = Math.PI / 12.5
}

export function updateRendererViewport(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
) {
  camera.aspect = width / height
  camera.fov = width < 1000 ? 49 : 75
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_RENDERER_PIXEL_RATIO))
  renderer.setSize(width, height)
}

export function createOrbObjects(
  scene: THREE.Scene,
  orbDataList: OrbData[],
  orbObjects: THREE.Object3D[],
  animations: gsap.core.Tween[],
) {
  const orbGeometry = new THREE.SphereGeometry(0.1, 32, 32)
  const orbMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0x4d00b9,
    roughness: 0.5,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  })
  const orbLight = new THREE.PointLight(0x4d00b9, 1, 1)

  orbDataList.forEach(({ name, position }) => {
    const orb = new THREE.Mesh(orbGeometry, orbMaterial)
    orb.name = name
    orb.position.set(position.x, position.y, position.z)
    orb.visible = false
    scene.add(orb)
    orbObjects.push(orb)

    animations.push(
      gsap.to(orb.scale, {
        duration: 2,
        x: 1.2,
        y: 1.2,
        z: 1.2,
        yoyo: true,
        repeat: -1,
        ease: 'power1.inOut',
      }),
    )

    const light = orbLight.clone()
    light.name = name
    light.position.set(position.x, position.y, position.z)
    light.visible = false
    scene.add(light)
  })
}

function disposeMaterialTextures(material: THREE.Material) {
  if (material instanceof THREE.MeshBasicMaterial) {
    if (material.map instanceof THREE.VideoTexture) {
      material.map.image.pause?.()
      material.map.image.src = ''
    }
    material.map?.dispose()
    material.envMap?.dispose()
  } else if (material instanceof THREE.MeshStandardMaterial) {
    if (material.map instanceof THREE.VideoTexture) {
      material.map.image.pause?.()
      material.map.image.src = ''
    }
    material.map?.dispose()
    material.normalMap?.dispose()
    material.roughnessMap?.dispose()
    material.metalnessMap?.dispose()
    material.aoMap?.dispose()
    material.emissiveMap?.dispose()
    material.bumpMap?.dispose()
    material.displacementMap?.dispose()
    material.envMap?.dispose()
  }

  material.dispose()
}

export function disposeSceneResources(scene: THREE.Scene) {
  scene.traverse(object => {
    if (object instanceof THREE.Light) {
      object.dispose()
      return
    }

    if (object instanceof THREE.Mesh) {
      object.geometry?.dispose()

      if (Array.isArray(object.material)) {
        object.material.forEach(disposeMaterialTextures)
      } else if (object.material) {
        disposeMaterialTextures(object.material)
      }
    }
  })

  while (scene.children.length > 0) {
    scene.remove(scene.children[0])
  }
}

/**
 * three's Raycaster ignores `visible`, so hidden objects still register hits.
 * Walk the parent chain to decide whether an intersection is actually on screen.
 */
export function isObjectVisible(object: THREE.Object3D | null): boolean {
  let current: THREE.Object3D | null = object
  while (current) {
    if (current.visible === false) return false
    current = current.parent
  }
  return true
}

export function isTapGesture(
  touchStart: { x: number; y: number; time: number },
  touchEnd: { x: number; y: number },
  maxDistance = 10,
  maxDuration = 300,
) {
  const deltaX = Math.abs(touchEnd.x - touchStart.x)
  const deltaY = Math.abs(touchEnd.y - touchStart.y)
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
  const timeDelta = Date.now() - touchStart.time

  return distance < maxDistance && timeDelta < maxDuration
}
