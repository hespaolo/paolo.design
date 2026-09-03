/**
 * Device orientation for the 3D room.
 *
 * Two things make this worth a file of its own. iOS 13+ hides the sensor behind
 * a permission that can only be requested from a user gesture and throws when it
 * is not, while every other browser just starts emitting events. And the angle
 * maths has a sign that is easy to get backwards: `alpha` grows counterclockwise,
 * so turning the phone to the right makes it *shrink*. Both are testable here
 * without a WebGL scene.
 */

export type GyroSupport = 'unsupported' | 'open' | 'needs-permission'

type PermissionCapable = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied' | 'prompt'>
}

/** Degrees of turn that reach the far end of the room. */
export const GYRO_YAW_RANGE = 40

export function getGyroSupport(): GyroSupport {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return 'unsupported'
  const ctor = window.DeviceOrientationEvent as PermissionCapable
  return typeof ctor.requestPermission === 'function' ? 'needs-permission' : 'open'
}

/** Asks iOS for the sensor; resolves true where no permission is needed. */
export async function requestGyroAccess(): Promise<boolean> {
  const support = getGyroSupport()
  if (support === 'unsupported') return false
  if (support === 'open') return true
  try {
    const ctor = window.DeviceOrientationEvent as PermissionCapable
    return (await ctor.requestPermission!()) === 'granted'
  } catch {
    // Safari rejects the call when it does not come from a user gesture.
    return false
  }
}

/** Signed turn from the reference heading, wrapped into [-180, 180]. */
export function yawDelta(alpha: number, reference: number): number {
  return ((((alpha - reference) % 360) + 540) % 360) - 180
}

/**
 * Turn of the phone to a look direction in -1..1, where 1 is the right wall.
 * The negation is the whole point: `alpha` counts counterclockwise, so turning
 * right lowers it, and feeding it through unchanged would pan the room the wrong
 * way.
 */
export function panFromYaw(alpha: number, reference: number, range = GYRO_YAW_RANGE): number {
  const delta = -yawDelta(alpha, reference)
  return Math.max(-1, Math.min(1, delta / range))
}
