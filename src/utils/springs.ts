// Motion physics in Apple's vocabulary (WWDC 2018, "Designing Fluid Interfaces").
//
// A spring is described by two numbers a designer can reason about instead of
// stiffness/damping/mass:
//   response      seconds the value takes to reach the target. Not a duration:
//                 the settle time emerges from the physics. Lower = snappier.
//   dampingRatio  1 = critically damped, settles without overshoot. Below 1 it
//                 bounces. Bounce is only right when the gesture that started
//                 the motion carried momentum (a flick, a throw); a panel that
//                 merely appears should not wobble.
//
// Every gesture-driven animation on the site goes through here so the seams
// between a drag and the spring that follows it share one set of numbers.

export interface SpringOptions {
  /** Velocity to start from, in px/s. Hand the pointer's release velocity here
   *  so the animation continues at the speed the finger left it. */
  velocity?: number
}

export function spring(response: number, dampingRatio = 1, { velocity }: SpringOptions = {}) {
  // Mass 1: stiffness and damping fall straight out of the two parameters.
  const omega = (2 * Math.PI) / response
  return {
    type: 'spring' as const,
    stiffness: omega * omega,
    damping: 2 * dampingRatio * omega,
    mass: 1,
    ...(velocity !== undefined ? { velocity } : {}),
  }
}

/**
 * Where a flick would come to rest on its own, relative to the current
 * position. Same exponential decay as scroll deceleration, so a throw lands
 * where a scroll with that velocity would. Snap to the target nearest the
 * projected point, not the nearest to where the finger let go.
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate)
}

/**
 * Progressive resistance past a boundary: the further past it, the less the
 * element follows. Real things slow down before they stop.
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}
