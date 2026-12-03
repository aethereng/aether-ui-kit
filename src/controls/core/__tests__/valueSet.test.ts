import { describe, it, expect } from 'vitest'
import { nearestIndex, neighbour, valueSet } from '../valueSet'

/* The one rule NumberField and Slider read a set of values by. */

describe('valueSet', () => {
  it('reads a set as its finite members, ascending, each once, whatever their spacing', () => {
    expect(valueSet([8, 2, 3, 12, 3, Number.NaN, Infinity])).toEqual([2, 3, 8, 12])
  })

  it('leaves the array it was given alone', () => {
    const given = [3, 1, 2]
    valueSet(given)
    expect(given).toEqual([3, 1, 2])
  })
})

describe('nearestIndex', () => {
  const set = [2, 3, 8, 12]
  it('finds the member nearest a number, inside and past both ends', () => {
    expect([1, 2, 2.4, 5, 7, 11, 100].map((x) => nearestIndex(set, x))).toEqual([0, 0, 0, 1, 2, 3, 3])
  })

  it('takes the larger of two members at the same distance', () => {
    expect(nearestIndex(set, 2.5)).toBe(1)
    expect(nearestIndex(set, 10)).toBe(3)
  })

  it('is -1 for an empty set', () => {
    expect(nearestIndex([], 4)).toBe(-1)
  })
})

describe('neighbour', () => {
  const set = [2, 3, 8, 12]
  it('is the member after or before a number, member or not', () => {
    expect(neighbour(set, 3, 1)).toBe(8)
    expect(neighbour(set, 3, -1)).toBe(2)
    expect(neighbour(set, 5, 1)).toBe(8)
    expect(neighbour(set, 5, -1)).toBe(3)
  })

  it('is undefined past an end', () => {
    expect(neighbour(set, 12, 1)).toBeUndefined()
    expect(neighbour(set, 2, -1)).toBeUndefined()
  })
})
