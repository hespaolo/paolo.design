import { useCallback, useEffect, useRef, useState } from 'react'
import { getGyroSupport, panFromYaw, requestGyroAccess } from '../../utils/gyro'

export type GyroLookState = 'unsupported' | 'pending' | 'active' | 'declined'

/**
 * Turns the phone into the way you look around the room.
 *
 * There is no in-page ask: where the sensor is open (Android) it simply starts
 * reading, and where it is gated (iOS 13+) the system sheet is raised on the
 * first touch of the room. That is not a stylistic choice — `requestPermission`
 * rejects unless it is called from a user gesture, so something has to be
 * touched first, and the room itself is the most natural thing to touch.
 *
 * Returns a ref holding the look direction in -1..1 (null while the sensor is
 * not driving), so turning the phone never goes through React, plus the state
 * the scene needs to know whether the arrows still have a job.
 */
export function useGyroLook(enabled: boolean) {
  const panRef = useRef<number | null>(null)
  const referenceRef = useRef<number | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const [state, setState] = useState<GyroLookState>('unsupported')

  const listen = useCallback(() => {
    if (cleanupRef.current) return
    referenceRef.current = null

    const handle = (event: DeviceOrientationEvent) => {
      if (event.alpha === null) return
      // First reading is the zero: you look straight ahead wherever you happen
      // to be standing, instead of being asked to face north.
      if (referenceRef.current === null) referenceRef.current = event.alpha
      panRef.current = panFromYaw(event.alpha, referenceRef.current)
    }

    window.addEventListener('deviceorientation', handle)
    cleanupRef.current = () => {
      window.removeEventListener('deviceorientation', handle)
      panRef.current = null
      referenceRef.current = null
      cleanupRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setState('unsupported')
      return
    }

    const support = getGyroSupport()
    if (support === 'unsupported') {
      setState('unsupported')
      return
    }

    if (support === 'open') {
      listen()
      setState('active')
      return () => cleanupRef.current?.()
    }

    setState('pending')

    let settled = false
    const askOnFirstTouch = async () => {
      if (settled) return
      settled = true
      stopWaiting()
      // Called first thing in the gesture handler: Safari rejects the request
      // once the call stack has left the user gesture.
      const granted = await requestGyroAccess()
      if (granted) {
        listen()
        setState('active')
      } else {
        setState('declined')
      }
    }

    const stopWaiting = () => {
      window.removeEventListener('pointerdown', askOnFirstTouch)
      window.removeEventListener('touchend', askOnFirstTouch)
    }

    window.addEventListener('pointerdown', askOnFirstTouch)
    window.addEventListener('touchend', askOnFirstTouch)

    return () => {
      stopWaiting()
      cleanupRef.current?.()
    }
  }, [enabled, listen])

  return { state, panRef }
}
