import { describe, it, expect } from 'vitest'
import { axisOf, drawable, linePath, nearestPoint, niceStep, playheadPoint, playheadStep, scaleOf, tickText } from '../plot'

describe('niceStep', () => {
  it('is 1, 2 or 5 times a power of ten, the first at or above the raw step', () => {
    expect(niceStep(0.7)).toBe(1)
    expect(niceStep(1)).toBe(1)
    expect(niceStep(1.2)).toBe(2)
    expect(niceStep(3)).toBe(5)
    expect(niceStep(6)).toBe(10)
    expect(niceStep(0.03)).toBeCloseTo(0.05, 12)
    expect(niceStep(240)).toBe(500)
  })

  it('is NaN for a raw step that is not a positive number', () => {
    expect(niceStep(0)).toBeNaN()
    expect(niceStep(-1)).toBeNaN()
    expect(niceStep(Number.NaN)).toBeNaN()
    expect(niceStep(Infinity)).toBeNaN()
  })
})

describe('axisOf', () => {
  it('holds 0 and the range, its ends on ticks a whole number of steps from 0', () => {
    const a = axisOf(0.3, 3.4)
    expect(a).toEqual({ lo: 0, hi: 4, ticks: [0, 1, 2, 3, 4] })
    const b = axisOf(-1.2, 0.4)
    expect(b.lo).toBe(-1.5)
    expect(b.hi).toBe(0.5)
    expect(b.ticks).toContain(0)
  })

  it('names its ticks at twelve figures, so a step of 0.1 gives 0.3 and not 0.30000000000000004', () => {
    expect(axisOf(0, 0.32).ticks).toEqual([0, 0.1, 0.2, 0.3, 0.4])
  })

  it('keeps its ends while points arrive inside the last tick, and moves them once a point passes it', () => {
    const before = axisOf(0, 3.1)
    expect(axisOf(0, 3.9)).toEqual(before)
    expect(axisOf(0, 4.1).hi).toBeGreaterThan(before.hi)
  })

  it('runs 0 to 1 with nothing to hold: no data, or every value 0', () => {
    const none = { lo: 0, hi: 1, ticks: [0, 0.5, 1] }
    expect(axisOf(Infinity, -Infinity)).toEqual(none)
    expect(axisOf(0, 0)).toEqual(none)
    expect(axisOf(Number.NaN, Number.NaN)).toEqual(none)
  })

  it('with zero false, holds the data and not 0, still on ticks', () => {
    expect(axisOf(12, 18, { zero: false })).toEqual({ lo: 12, hi: 18, ticks: [12, 14, 16, 18] })
    expect(axisOf(12, 18)).toEqual({ lo: 0, hi: 20, ticks: [0, 5, 10, 15, 20] })
  })

  it('with zero false and every value one number, holds 0 as well, so it has a length', () => {
    expect(axisOf(5, 5, { zero: false })).toEqual(axisOf(0, 5))
  })

  it('with a range, keeps those ends whatever the data, its ticks the clean steps between them', () => {
    expect(axisOf(0.2, 0.4, { range: [0, 1] })).toEqual({ lo: 0, hi: 1, ticks: [0, 0.5, 1] })
    expect(axisOf(0, 7, { range: [0, 1] }).hi).toBe(1)
    const odd = axisOf(0, 1, { range: [0.05, 0.9] })
    expect(odd.lo).toBe(0.05)
    expect(odd.hi).toBe(0.9)
    expect(odd.ticks).toEqual([0.5])
  })

  it('ignores a range that is not two numbers in order', () => {
    expect(axisOf(0.3, 3.4, { range: [1, 1] })).toEqual(axisOf(0.3, 3.4))
    expect(axisOf(0.3, 3.4, { range: [2, Number.NaN] })).toEqual(axisOf(0.3, 3.4))
  })

  it('spans about `target` steps', () => {
    expect(axisOf(0, 10, { target: 2 }).ticks).toEqual([0, 5, 10])
    expect(axisOf(0, 10, { target: 10 }).ticks).toHaveLength(11)
  })
})

describe('tickText', () => {
  it('uses format where one is given', () => {
    expect(tickText(0.5, (v) => `${v * 100} %`)).toBe('50 %')
  })
  it('is the number as it is otherwise, with no minus on 0', () => {
    expect(tickText(2.5)).toBe('2.5')
    expect(tickText(-0)).toBe('0')
  })
})

describe('drawable', () => {
  it('is true only where both numbers are finite', () => {
    expect(drawable({ x: 1, y: 2 })).toBe(true)
    expect(drawable({ x: Number.NaN, y: 2 })).toBe(false)
    expect(drawable({ x: 1, y: Infinity })).toBe(false)
  })
})

describe('scaleOf', () => {
  it('maps the low end to `from` and the high end to `to`, to a tenth of a pixel', () => {
    const y = scaleOf({ lo: 0, hi: 3, ticks: [] }, 100, 10)
    expect(y(0)).toBe(100)
    expect(y(3)).toBe(10)
    expect(y(1)).toBe(70)
    expect(scaleOf({ lo: 0, hi: 3, ticks: [] }, 0, 100)(1)).toBe(33.3)
  })
})

describe('linePath', () => {
  const id = (p: { x: number; y: number }) => p
  it('draws one line through the points in their order', () => {
    expect(linePath([{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 1 }], id)).toBe('M0 0L1 2L2 1')
  })
  it('breaks at a point that is not a number and starts again after it', () => {
    expect(linePath([{ x: 0, y: 0 }, { x: Number.NaN, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 0 }], id)).toBe('M0 0M2 1L3 0')
  })
  it('is empty with no point to draw', () => {
    expect(linePath([{ x: Number.NaN, y: 0 }], id)).toBe('')
  })
})

describe('nearestPoint', () => {
  it('tells two points at one x apart by where the pointer stands', () => {
    const fold = [{ x: 50, y: 80 }, { x: 50, y: 20 }]
    expect(nearestPoint(51, 75, fold)).toBe(0)
    expect(nearestPoint(51, 25, fold)).toBe(1)
  })
  it('passes over a point that is not a number, and is -1 where none is', () => {
    expect(nearestPoint(0, 0, [{ x: Number.NaN, y: 0 }, { x: 9, y: 9 }])).toBe(1)
    expect(nearestPoint(0, 0, [{ x: Number.NaN, y: Number.NaN }])).toBe(-1)
    expect(nearestPoint(0, 0, [])).toBe(-1)
  })
})

describe('playheadPoint', () => {
  const pts = [{ x: 0, y: 0 }, { x: 2, y: 4 }, { x: Number.NaN, y: 1 }, { x: 6, y: 6 }]
  it('stands on a point at a whole place, and that far along a segment between two', () => {
    expect(playheadPoint(1, pts)).toEqual({ x: 2, y: 4 })
    expect(playheadPoint(0.25, pts)).toEqual({ x: 0.5, y: 1 })
  })
  it('stands on an end past either end', () => {
    expect(playheadPoint(-3, pts)).toEqual({ x: 0, y: 0 })
    expect(playheadPoint(9, pts)).toEqual({ x: 6, y: 6 })
  })
  it('is null where the line is broken, for a place that is not a number, and with no point', () => {
    expect(playheadPoint(2, pts)).toBeNull()
    expect(playheadPoint(1.5, pts)).toBeNull()
    expect(playheadPoint(Number.NaN, pts)).toBeNull()
    expect(playheadPoint(0, [])).toBeNull()
  })
})

describe('playheadStep', () => {
  const stops = [0, 1, 3, 4]
  it('steps to the next stop or the one before, passing over a place that is not a stop', () => {
    expect(playheadStep(1, stops, 1)).toBe(3)
    expect(playheadStep(3, stops, -1)).toBe(1)
  })
  it('steps from between two stops to the one on the side asked for', () => {
    expect(playheadStep(1.5, stops, 1)).toBe(3)
    expect(playheadStep(1.5, stops, -1)).toBe(1)
  })
  it('reaches the ends, stays at an end, and is null with no stop', () => {
    expect(playheadStep(1, stops, 'first')).toBe(0)
    expect(playheadStep(1, stops, 'last')).toBe(4)
    expect(playheadStep(4, stops, 1)).toBe(4)
    expect(playheadStep(0, stops, -1)).toBe(0)
    expect(playheadStep(0, [], 1)).toBeNull()
  })
})
