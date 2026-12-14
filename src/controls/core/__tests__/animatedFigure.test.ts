import { describe, expect, it } from 'vitest'
import { holdFrame } from '../animatedFigure'

/** A root whose animations are plain records, and the options each getAnimations call was given. */
function rootWith(count: number) {
  const animations = Array.from({ length: count }, () => ({ currentTime: 0 as number | null }))
  const asked: unknown[] = []
  const root = {
    getAnimations: (options?: unknown) => {
      asked.push(options)
      return animations
    },
  } as unknown as Element
  return { root, animations, asked }
}

describe('the frame an animated figure holds', () => {
  it('puts every animation under the root at the moment given, in milliseconds', () => {
    const { root, animations, asked } = rootWith(3)
    holdFrame(root, 1.8)
    expect(animations.map((a) => a.currentTime)).toEqual([1800, 1800, 1800])
    expect(asked).toEqual([{ subtree: true }])
  })

  it('holds the first frame for zero, a time below zero and a time that is not a number', () => {
    for (const seconds of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const { root, animations } = rootWith(1)
      animations[0]!.currentTime = 500
      holdFrame(root, seconds)
      expect(animations[0]!.currentTime, String(seconds)).toBe(0)
    }
  })

  it('does nothing where the browser has no getAnimations', () => {
    expect(() => holdFrame({} as Element, 1)).not.toThrow()
  })
})
