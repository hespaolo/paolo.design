import { describe, it, expect, afterEach, vi } from 'vitest'
import { getGyroSupport, panFromYaw, requestGyroAccess, yawDelta } from '../gyro'

type MutableWindow = typeof globalThis & {
  DeviceOrientationEvent?: unknown
}

const setDeviceOrientation = (value: unknown) => {
  ;(window as MutableWindow).DeviceOrientationEvent = value
}

const original = (window as MutableWindow).DeviceOrientationEvent

afterEach(() => {
  setDeviceOrientation(original)
})

describe('gyro support', () => {
  it('reports unsupported when the browser has no DeviceOrientationEvent', () => {
    delete (window as MutableWindow).DeviceOrientationEvent
    expect(getGyroSupport()).toBe('unsupported')
  })

  it('reports open where the sensor needs no permission (Android)', () => {
    setDeviceOrientation(function () {})
    expect(getGyroSupport()).toBe('open')
  })

  it('reports needs-permission where requestPermission exists (iOS 13+)', () => {
    setDeviceOrientation(Object.assign(function () {}, { requestPermission: vi.fn() }))
    expect(getGyroSupport()).toBe('needs-permission')
  })
})

describe('requestGyroAccess', () => {
  it('resolves true without asking where no permission is involved', async () => {
    setDeviceOrientation(function () {})
    await expect(requestGyroAccess()).resolves.toBe(true)
  })

  it('passes on the answer from iOS', async () => {
    setDeviceOrientation(
      Object.assign(function () {}, { requestPermission: vi.fn().mockResolvedValue('granted') }),
    )
    await expect(requestGyroAccess()).resolves.toBe(true)

    setDeviceOrientation(
      Object.assign(function () {}, { requestPermission: vi.fn().mockResolvedValue('denied') }),
    )
    await expect(requestGyroAccess()).resolves.toBe(false)
  })

  it('treats a throw as a no, which is what Safari does outside a gesture', async () => {
    setDeviceOrientation(
      Object.assign(function () {}, {
        requestPermission: vi.fn().mockRejectedValue(new Error('requires user gesture')),
      }),
    )
    await expect(requestGyroAccess()).resolves.toBe(false)
  })
})

describe('yawDelta', () => {
  it('wraps across the 0/360 seam instead of spinning the room', () => {
    expect(yawDelta(10, 350)).toBe(20)
    expect(yawDelta(350, 10)).toBe(-20)
  })

  it('is zero at the reference heading', () => {
    expect(yawDelta(123, 123)).toBe(0)
  })
})

describe('panFromYaw', () => {
  it('turning the phone right looks right', () => {
    // alpha counts counterclockwise, so a right turn lowers it.
    expect(panFromYaw(330, 350)).toBeGreaterThan(0)
  })

  it('turning the phone left looks left', () => {
    expect(panFromYaw(10, 350)).toBeLessThan(0)
  })

  it('clamps at the walls instead of running past them', () => {
    expect(panFromYaw(270, 0)).toBe(1)
    expect(panFromYaw(90, 0)).toBe(-1)
  })

  it('reaches the wall exactly at the end of its range', () => {
    expect(panFromYaw(320, 0, 40)).toBe(1)
    expect(panFromYaw(340, 0, 40)).toBeCloseTo(0.5)
  })
})
