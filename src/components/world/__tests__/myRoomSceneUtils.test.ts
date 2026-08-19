import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  DEFAULT_CAMERA_POSITION,
  MAX_RENDERER_PIXEL_RATIO,
  getWebGLUnavailableMessage,
  isObjectVisible,
  isTapGesture,
} from '../myRoomSceneUtils'

describe('DEFAULT_CAMERA_POSITION', () => {
  it('has expected default values', () => {
    expect(DEFAULT_CAMERA_POSITION).toEqual({ x: 0, y: 0, z: 6.5 })
  })
})

describe('MAX_RENDERER_PIXEL_RATIO', () => {
  it('is capped at 2', () => {
    expect(MAX_RENDERER_PIXEL_RATIO).toBe(2)
  })
})

describe('getWebGLUnavailableMessage', () => {
  it('returns a base message when called without an error', () => {
    const msg = getWebGLUnavailableMessage()
    expect(msg).toContain('3D graphics are not available')
  })

  it('appends error message when Error is provided', () => {
    const msg = getWebGLUnavailableMessage(new Error('GPU crashed'))
    expect(msg).toContain('3D graphics are not available')
    expect(msg).toContain('GPU crashed')
  })

  it('returns base message for non-Error values', () => {
    const msg = getWebGLUnavailableMessage('some string')
    expect(msg).toContain('3D graphics are not available')
    expect(msg).not.toContain('some string')
  })
})

describe('isTapGesture', () => {
  it('returns true for a quick, short-distance tap', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 100 }
    const touchEnd = { x: 102, y: 201 }
    expect(isTapGesture(touchStart, touchEnd)).toBe(true)
  })

  it('returns false for a long swipe', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 50 }
    const touchEnd = { x: 200, y: 300 }
    expect(isTapGesture(touchStart, touchEnd)).toBe(false)
  })

  it('returns false when the tap takes too long', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 500 }
    const touchEnd = { x: 101, y: 201 }
    expect(isTapGesture(touchStart, touchEnd)).toBe(false)
  })

  it('respects custom maxDistance', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 50 }
    const touchEnd = { x: 115, y: 200 }
    // Default maxDistance=10 would fail, but custom 20 should pass
    expect(isTapGesture(touchStart, touchEnd, 20)).toBe(true)
    expect(isTapGesture(touchStart, touchEnd, 10)).toBe(false)
  })

  it('respects custom maxDuration', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 250 }
    const touchEnd = { x: 101, y: 200 }
    // Default maxDuration=300ms would pass
    expect(isTapGesture(touchStart, touchEnd, 10, 300)).toBe(true)
    // But 200ms maxDuration would fail
    expect(isTapGesture(touchStart, touchEnd, 10, 200)).toBe(false)
  })

  it('handles zero-distance tap', () => {
    const touchStart = { x: 100, y: 200, time: Date.now() - 10 }
    const touchEnd = { x: 100, y: 200 }
    expect(isTapGesture(touchStart, touchEnd)).toBe(true)
  })
})
describe('isObjectVisible', () => {
  it('returns true for a visible object', () => {
    expect(isObjectVisible(new THREE.Object3D())).toBe(true)
  })

  it('returns false for a hidden object', () => {
    const object = new THREE.Object3D()
    object.visible = false
    expect(isObjectVisible(object)).toBe(false)
  })

  it('returns false for a visible child of a hidden parent', () => {
    const parent = new THREE.Object3D()
    parent.visible = false
    const child = new THREE.Object3D()
    parent.add(child)
    expect(isObjectVisible(child)).toBe(false)
  })

  it('returns true when the whole chain is visible', () => {
    const parent = new THREE.Object3D()
    const child = new THREE.Object3D()
    parent.add(child)
    expect(isObjectVisible(child)).toBe(true)
  })

  it('returns true for a null object', () => {
    expect(isObjectVisible(null)).toBe(true)
  })
})
