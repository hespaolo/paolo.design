import { describe, it, expect, afterEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useGyroLook } from '../useGyroLook'

type MutableWindow = typeof globalThis & { DeviceOrientationEvent?: unknown }

const original = (window as MutableWindow).DeviceOrientationEvent

/** Android shape: the sensor is simply there. */
const openSensor = () => {
  ;(window as MutableWindow).DeviceOrientationEvent = function () {}
}

/** iOS 13+ shape: the sensor is behind a permission call. */
const gatedSensor = (answer: 'granted' | 'denied') => {
  const requestPermission = vi.fn().mockResolvedValue(answer)
  ;(window as MutableWindow).DeviceOrientationEvent = Object.assign(function () {}, {
    requestPermission,
  })
  return requestPermission
}

const turnPhone = (alpha: number) =>
  act(() => {
    window.dispatchEvent(Object.assign(new Event('deviceorientation'), { alpha }))
  })

const touchTheRoom = async () => {
  await act(async () => {
    window.dispatchEvent(new Event('pointerdown'))
    await Promise.resolve()
  })
}

afterEach(() => {
  ;(window as MutableWindow).DeviceOrientationEvent = original
})

describe('useGyroLook', () => {
  it('stays out of the way on desktop', () => {
    openSensor()
    const { result } = renderHook(() => useGyroLook(false))
    expect(result.current.state).toBe('unsupported')
  })

  it('reads straight away where the sensor needs no permission', () => {
    openSensor()
    const { result } = renderHook(() => useGyroLook(true))
    expect(result.current.state).toBe('active')

    turnPhone(200) // first reading is the reference
    expect(result.current.panRef.current).toBeCloseTo(0)
    turnPhone(180) // a right turn lowers alpha and must look right
    expect(result.current.panRef.current).toBeGreaterThan(0)
  })

  it('does not ask iOS until the room is touched', async () => {
    const requestPermission = gatedSensor('granted')
    const { result } = renderHook(() => useGyroLook(true))

    expect(result.current.state).toBe('pending')
    expect(requestPermission).not.toHaveBeenCalled()

    await touchTheRoom()
    expect(requestPermission).toHaveBeenCalledOnce()
    await waitFor(() => expect(result.current.state).toBe('active'))
  })

  it('asks once, not on every tap', async () => {
    const requestPermission = gatedSensor('granted')
    renderHook(() => useGyroLook(true))

    await touchTheRoom()
    await touchTheRoom()
    await touchTheRoom()
    expect(requestPermission).toHaveBeenCalledOnce()
  })

  it('falls back to the arrows when the permission is refused', async () => {
    gatedSensor('denied')
    const { result } = renderHook(() => useGyroLook(true))

    await touchTheRoom()
    await waitFor(() => expect(result.current.state).toBe('declined'))
    expect(result.current.panRef.current).toBeNull()
  })

  it('never touches a sensor the browser does not have', () => {
    delete (window as MutableWindow).DeviceOrientationEvent
    const { result } = renderHook(() => useGyroLook(true))
    expect(result.current.state).toBe('unsupported')
  })

  it('stops listening when the room unmounts', () => {
    openSensor()
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useGyroLook(true))
    unmount()
    expect(removeSpy).toHaveBeenCalledWith('deviceorientation', expect.any(Function))
    removeSpy.mockRestore()
  })
})
