// @vitest-environment node
// Words a number column's cell holds in place of a number (a dash, "varies", a note the app gives): the cell shows them as
// they are, they read as no unit, a search finds them and the column is wide enough for them; a number typed over them is
// taken in the unit shown, and words typed are refused as before.
import { describe, expect, it } from 'vitest'
import { cellChange, cellText, cellWords, columnWidths, holdsWords, matches, tableColumns, type TableColumn } from '..'
import { PARTS, UNITS, row } from './toy'

const col = (key: string): TableColumn => tableColumns(PARTS).find((c) => c.key === key)!
const size = col('size')
const atY = col('at.y')
const made = col('made')
/** A character 8 px wide, as where nothing lays out. */
const measure = (text: string) => text.length * 8

describe('words in a number column', () => {
  it('shows the words a number cell holds as they are, and a number in its unit as before', () => {
    expect(cellText(PARTS, { size: 'varies' }, size, UNITS)).toBe('varies')
    expect(cellText(PARTS, { at: [0, 'n/a', 0] }, atY, UNITS), 'one number of a vector').toBe('n/a')
    expect(cellText(PARTS, { size: 0.0125 }, size, UNITS), 'a number, in mm').toBe('12.5')
    expect(cellText(PARTS, { size: true }, size, UNITS), 'a value that is neither shows nothing').toBe('')
  })

  it('tells a number cell holding words from one holding a number, nothing, or a text column', () => {
    expect(holdsWords({ size: 'varies' }, size)).toBe(true)
    expect(holdsWords({ at: [0, 'n/a', 0] }, atY)).toBe(true)
    expect([holdsWords({ size: 0.01 }, size), holdsWords({}, size), holdsWords({ size: '' }, size), holdsWords({ made: 'Ann' }, made)]).toEqual([false, false, false, false])
  })

  it('reads the words alone, with no unit after them, and a number with its unit', () => {
    expect(cellWords(PARTS, { size: 'varies' }, size, UNITS)).toBe('varies')
    expect(cellWords(PARTS, { size: 0.0125 }, size, UNITS)).toBe('12.5 mm')
  })

  it('finds a row by the words, and widens the column to hold them', () => {
    expect(matches(PARTS, row('p1', { size: 'not measured' }), [size], 'measured', UNITS)).toBe(true)
    expect(matches(PARTS, row('p1', { size: 0.01 }), [size], 'measured', UNITS)).toBe(false)
    const width = (rows: ReturnType<typeof row>[]) => columnWidths(PARTS, [size], rows, UNITS, () => [], measure).get('size')
    expect(width([row('p1', { size: 0.01 }), row('p2', { size: 'not measured' })])).toBe('not measured'.length * 8 + 22)
    expect(width([row('p1', { size: 0.01 })]), 'numbers only: the floor').toBe(48)
  })

  it('gives nothing for a cell left as its words, takes a number typed over them in the unit shown, and refuses words typed', () => {
    const r = row('p1', { size: 'varies' })
    expect(cellChange(PARTS, r, size, 'varies', [], new Set(['p1']), UNITS)).toBeNull()
    expect(cellChange(PARTS, r, size, '12.5', [], new Set(['p1']), UNITS)).toEqual({ values: [{ id: 'p1', record: r.record, value: 0.0125 }] })
    expect(cellChange(PARTS, r, size, 'about 12', [], new Set(['p1']), UNITS)).toEqual({ refused: { row: 'p1', words: 'Number only' } })
  })
})
