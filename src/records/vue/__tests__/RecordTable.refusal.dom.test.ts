// A refusal beside a cell of a record table is a chip: a Badge edged in the danger tone that holds the refusal's words,
// in the alert a screen reader reads out as it appears, the words as they were.
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import type { CellRefusal, Row } from '../../core'
import { PARTS, UNITS, row } from '../../core/__tests__/toy'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

enableAutoUnmount(afterEach)

const parts = (): Row[] => [row('p1', { size: 0.01, stock: 's1' }), row('p2', { size: 0.02, stock: 's2' }), row('p3', { size: 0.03, stock: 's1' })]
function table(answer: CellRefusal | null = null) {
  return mount(RecordTable, { props: { kind: PARTS, rows: parts(), units: UNITS, run: () => answer }, attachTo: document.body })
}
const cell = (w: VueWrapper, at: string) => w.find(`[data-cell="${at}"]`)
async function give(c: DOMWrapper<Element>, value: string): Promise<void> {
  ;(c.element as HTMLInputElement).value = value
  await c.trigger('change')
}
/** The refusal beside a cell: the alert's role and words, and the chip in it with its classes and words. */
function refusalAt(w: VueWrapper, at: string) {
  const issue = cell(w, at).element.closest('td')!.querySelector('[data-cell-issue]')
  const chip = issue?.querySelector('.aether-badge')
  return issue === null || issue === undefined
    ? null
    : {
        role: issue.getAttribute('role'),
        words: issue.textContent!.trim(),
        chip: chip ? { classes: [...chip.classList].filter((c) => c.startsWith('aether-badge')), words: chip.textContent!.trim() } : null,
      }
}
const DANGER_CHIP = ['aether-badge', 'aether-badge--danger', 'aether-badge--wrap', 'aether-badge--edged']

describe('a refusal beside a cell', () => {
  it("draws the table's own refusal as a chip edged in the danger tone, its words read out as an alert", async () => {
    const w = table()
    await give(cell(w, 'p1:size'), 'ten')
    expect(refusalAt(w, 'p1:size')).toEqual({ role: 'alert', words: 'Number only', chip: { classes: DANGER_CHIP, words: 'Number only' } })
    expect(cell(w, 'p1:size').attributes('aria-invalid'), 'the box it refuses is marked').toBe('true')
  })

  it("draws the app's refusal of a change to several rows as the same chip, naming the row", async () => {
    const w = table({ row: 'p2', words: 'Too large' })
    for (const id of ['p1', 'p2']) await w.find(`[data-table-tick="${id}"]`).trigger('click')
    await give(cell(w, 'p1:size'), '98')
    expect(refusalAt(w, 'p1:size')).toEqual({ role: 'alert', words: 'Refused for p2: Too large', chip: { classes: DANGER_CHIP, words: 'Refused for p2: Too large' } })
  })

  it('draws no chip where nothing is refused, and none once a refused cell takes a change', async () => {
    const w = table()
    expect(w.findAll('.aether-badge').length, 'at mount').toBe(0)
    await give(cell(w, 'p1:size'), 'ten')
    expect(w.findAll('.aether-badge').length, 'precondition: refused').toBe(1)
    await give(cell(w, 'p1:size'), '20')
    expect([refusalAt(w, 'p1:size'), w.findAll('.aether-badge').length]).toEqual([null, 0])
  })

  it("sets the chip's lines closer than a Badge's own, so words on two lines keep the row 38px high", async () => {
    const w = table()
    await give(cell(w, 'p1:size'), 'ten')
    expect(w.find('[data-cell-issue] .aether-badge').classes()).toContain('aether-record-table__chip')
    // Two lines of 11px at 1.25, with the chip's 1px padding and 1px edge each side: 31.5px, within a dense field's 33px.
    expect(declared(stylesOf('records/vue/RecordTable.vue'), '.aether-record-table__issue .aether-record-table__chip')['line-height']).toBe('1.25')
    // The other arm: a Badge elsewhere keeps its own line height and size.
    const badge = declared(stylesOf('controls/vue/Badge.vue'), '.aether-badge')
    expect([badge['line-height'], badge['font-size'], badge.padding]).toEqual(['1.6', '11px', '1px 8px'])
  })
})
