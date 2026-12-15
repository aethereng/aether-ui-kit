// Words a number column's record holds in place of a number (a dash, "varies", a note the app gives). A table that shows
// rows only draws them in the cell, set right with the figures, in the table's own face and the soft ink, with a tooltip
// where they are cut; a table that takes changes holds them in the cell's field, where a number typed over them is taken.
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import { tableColumns, type CellRefusal, type Row, type RowValue } from '../../core'
import { PARTS, UNITS, row } from '../../core/__tests__/toy'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

enableAutoUnmount(afterEach)

const LONG = 'not measured on site before the frame was closed in'
const parts = (): Row[] => [row('p1', { size: 0.01, stock: 's1' }), row('p2', { size: 'varies', stock: 's2' }), row('p3', { size: LONG, stock: 's1' })]
const optionsOf = () => ['s1', 's2']
function table(more: Record<string, unknown> = {}) {
  const runs: { field: string; values: { id: string; value: unknown }[] }[] = []
  const run = (field: string, values: readonly RowValue[]): CellRefusal | null => {
    runs.push({ field, values: values.map((v) => ({ id: v.id, value: v.value })) })
    return null
  }
  const w = mount(RecordTable, { props: { kind: PARTS, rows: parts(), units: UNITS, run, optionsOf, ...more }, attachTo: document.body })
  return { w, runs }
}
const cell = (w: VueWrapper, at: string) => w.find(`[data-cell="${at}"]`)
const tdOf = (w: VueWrapper, at: string) => cell(w, at).element.closest('td')!
/** A cell's words as drawn, without those of a tooltip in it. */
function wordsOf(el: Element): string {
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('[role="tooltip"]').forEach((t) => t.remove())
  return copy.textContent!.trim()
}
async function give(c: DOMWrapper<Element>, value: string): Promise<void> {
  ;(c.element as HTMLInputElement).value = value
  await c.trigger('change')
}

describe('words in a number column, in a table that shows rows only', () => {
  it('draws the words in the cell, set right with the figures and marked as words; a number cell is not so marked', () => {
    const { w } = table({ editable: false })
    expect(wordsOf(tdOf(w, 'p2:size'))).toBe('varies')
    expect([...tdOf(w, 'p2:size').classList].filter((c) => c.startsWith('aether-record-table__'))).toEqual(['aether-record-table__number', 'aether-record-table__cell--words'])
    expect([wordsOf(tdOf(w, 'p1:size')), [...tdOf(w, 'p1:size').classList]]).toEqual(['10', ['aether-record-table__number']])
    const words = w.findAll('td.aether-record-table__cell--words').map((td) => td.element.closest('tr')!.dataset.tableRow)
    expect(words, 'only the cells that hold words, in every column').toEqual(['p2', 'p3'])
  })

  it('gives words its column cuts a tooltip that holds them whole and a tab stop; a number has neither', () => {
    const { w } = table({ editable: false })
    const long = tdOf(w, 'p3:size')
    expect([long.querySelector('[role="tooltip"]')?.textContent?.trim(), cell(w, 'p3:size').attributes('tabindex')]).toEqual([LONG, '0'])
    for (const at of ['p1:size', 'p2:size']) {
      expect([at, tdOf(w, at).querySelector('[role="tooltip"]'), cell(w, at).attributes('tabindex')]).toEqual([at, null, undefined])
    }
  })

  it("sets the words in the table's own face and the soft ink, and the figures in the mono face as before", () => {
    const sheet = stylesOf('records/vue/RecordTable.vue')
    const words = declared(sheet, '.aether-record-table__table td.aether-record-table__cell--words')
    expect([words['font-family'], words.color]).toEqual(['inherit', 'var(--aether-ink-soft)'])
    const figures = declared(sheet, '.aether-record-table__table td.aether-record-table__number')
    expect([figures['font-family'], figures.color]).toEqual(['var(--aether-font-mono)', undefined])
  })
})

describe('words in a number column, in a table that takes changes', () => {
  it('holds the words in the cell field, and marks no cell as words', () => {
    const { w } = table()
    expect([(cell(w, 'p2:size').element as HTMLInputElement).value, (cell(w, 'p1:size').element as HTMLInputElement).value]).toEqual(['varies', '10'])
    expect(w.findAll('.aether-record-table__cell--words').length).toBe(0)
    expect(tableColumns(PARTS).find((c) => c.key === 'size')!.kind, 'the column is still a number column').toBe('number')
  })

  it('gives nothing for Enter on the words as they are, takes a number typed over them, and refuses words typed', async () => {
    const { w, runs } = table()
    await cell(w, 'p2:size').trigger('keydown', { key: 'Enter' })
    expect(runs).toEqual([])
    await give(cell(w, 'p2:size'), 'about 12')
    expect([runs, tdOf(w, 'p2:size').querySelector('[data-cell-issue]')?.textContent?.trim()]).toEqual([[], 'Number only'])
    await give(cell(w, 'p2:size'), '12.5')
    expect(runs).toEqual([{ field: 'size', values: [{ id: 'p2', value: 0.0125 }] }])
  })
})
