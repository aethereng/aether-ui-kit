import { describe, expect, it } from 'vitest'
import { holdsTyped, numberCommit, readNumber } from '../numberCommit'

describe('readNumber', () => {
  it('reads a blank box as none, a number as itself, and anything else as no number', () => {
    expect(readNumber('  ')).toBeNull()
    expect(readNumber(' 2.5 ')).toBe(2.5)
    expect(readNumber('−3')).toBe(-3)
    expect(readNumber('2,5')).toBeUndefined()
    expect(readNumber('Infinity')).toBeUndefined()
  })
})

describe('numberCommit', () => {
  it('keeps the held number while the box still shows it', () => {
    expect(numberCommit({ text: '0.3', shown: '0.3', held: 0.30000000000000004 })).toEqual({ kind: 'keep' })
  })

  it('keeps the held number where the text reads as it', () => {
    expect(numberCommit({ text: '0.10', shown: '0.1', held: 0.1 })).toEqual({ kind: 'keep' })
    expect(numberCommit({ text: '-0', shown: '0', held: 0 })).toEqual({ kind: 'keep' })
    expect(numberCommit({ text: '', shown: '', held: undefined })).toEqual({ kind: 'keep' })
  })

  it('gives another number, and a blank box as null', () => {
    expect(numberCommit({ text: '9', shown: '2', held: 2 })).toEqual({ kind: 'give', value: 9 })
    expect(numberCommit({ text: '', shown: '2', held: 2 })).toEqual({ kind: 'give', value: null })
  })

  it('refuses text that is no number, and a box that cannot read its own text', () => {
    expect(numberCommit({ text: 'abc', shown: '2', held: 2 })).toEqual({ kind: 'refuse' })
    expect(numberCommit({ text: '', shown: '', held: undefined, bad: true })).toEqual({ kind: 'refuse' })
  })

  it('reads the text with the reading it is given', () => {
    const inMillimetres = (t: string) => {
      const n = readNumber(t)
      return typeof n === 'number' ? n / 1000 : n
    }
    expect(numberCommit({ text: '5', shown: '4', held: 0.004 }, inMillimetres)).toEqual({ kind: 'give', value: 0.005 })
    expect(numberCommit({ text: '4.0', shown: '4', held: 0.004 }, inMillimetres)).toEqual({ kind: 'keep' })
  })
})

describe('holdsTyped', () => {
  it('holds typed text where the box shows anything but the held number, or text it cannot read', () => {
    expect(holdsTyped({ text: '2', shown: '2', held: 2 })).toBe(false)
    expect(holdsTyped({ text: '9', shown: '2', held: 2 })).toBe(true)
    expect(holdsTyped({ text: '', shown: '', held: undefined, bad: true })).toBe(true)
  })
})
