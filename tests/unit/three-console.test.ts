import { Clock, warn } from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '../../src/threeConsole'

describe('three console filter', () => {
  afterEach(() => vi.restoreAllMocks())

  it('drops only the THREE.Clock deprecation notice', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    new Clock()
    expect(spy).not.toHaveBeenCalled()
  })

  it('passes every other three.js warning through', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    warn('WebGLRenderer: something real')
    expect(spy).toHaveBeenCalledWith('THREE.WebGLRenderer: something real')
  })
})
