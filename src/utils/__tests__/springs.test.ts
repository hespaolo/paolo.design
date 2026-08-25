import { describe, it, expect } from 'vitest'
import { project, rubberband, spring } from '../springs'

describe('spring(response, dampingRatio)', () => {
  it('maps Apple response/damping to a critically damped framer spring', () => {
    // response 0.4s, ratio 1: omega = 2*pi/0.4 = 15.7 -> k = 246.7, c = 31.4
    const s = spring(0.4, 1)
    expect(s.type).toBe('spring')
    expect(s.mass).toBe(1)
    expect(s.stiffness).toBeCloseTo(246.74, 1)
    expect(s.damping).toBeCloseTo(31.42, 1)
    // ratio = c / (2 * sqrt(k * m)) must come back as 1
    expect(s.damping / (2 * Math.sqrt(s.stiffness * s.mass))).toBeCloseTo(1, 6)
  })

  it('lowers the damping coefficient, not the stiffness, for a bouncier ratio', () => {
    const tight = spring(0.4, 1)
    const bouncy = spring(0.4, 0.8)
    expect(bouncy.stiffness).toBeCloseTo(tight.stiffness, 6)
    expect(bouncy.damping).toBeCloseTo(tight.damping * 0.8, 6)
  })

  it('gets stiffer as response shrinks', () => {
    expect(spring(0.2).stiffness).toBeGreaterThan(spring(0.4).stiffness)
  })

  it('only carries a velocity when one is handed in', () => {
    expect('velocity' in spring(0.3)).toBe(false)
    expect(spring(0.3, 1, { velocity: 800 }).velocity).toBe(800)
    // zero is a real velocity (a button press), not "unset"
    expect(spring(0.3, 1, { velocity: 0 }).velocity).toBe(0)
  })
})

describe('project(velocity)', () => {
  it('is Apple’s exponential decay, so 1000px/s at 0.998 lands about 499px away', () => {
    expect(project(1000)).toBeCloseTo(499, 0)
  })

  it('keeps the sign of the flick and scales linearly', () => {
    expect(project(-500)).toBeCloseTo(-project(500), 6)
    expect(project(500)).toBeCloseTo(project(1000) / 2, 6)
  })

  it('travels less with a snappier deceleration rate', () => {
    expect(project(1000, 0.99)).toBeLessThan(project(1000, 0.998))
  })
})

describe('rubberband(overshoot, dimension)', () => {
  it('follows less and less the further past the edge', () => {
    const a = rubberband(50, 400)
    const b = rubberband(100, 400)
    expect(a).toBeLessThan(50)
    expect(b - a).toBeLessThan(a) // second 50px adds less than the first 50px
    expect(rubberband(-50, 400)).toBeCloseTo(-a, 6)
  })
})
