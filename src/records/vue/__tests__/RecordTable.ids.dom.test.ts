// Ids that hold single spaces, as catalogue designations do (HE 220 A), on each way a record table carries an id: the row's
// key and its name, the press that opens it, the search, a tick, a change made to ticked rows, lines pasted down a column,
// and a choice of a record whose id holds spaces.
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import type { CellRefusal, Row, RowValue } from '../../core'
import { PARTS, UNITS, row } from '../../core/__tests__/toy'
import type { Json } from '../../../verbs'

enableAutoUnmount(afterEach)

const IDS = ['HE 220 A', 'HE 240 A', 'IPE 300']
const STOCKS = ['S 355 J2', 'S 275']
const rows = (): Row[] => IDS.map((id, i) => row(id, { size: 0.01 * (i + 1), stock: STOCKS[0]!, made: 'x' }))
function table(more: Record<string, unknown> = {}) {
  const given: { field: string; values: { id: string; value: Json }[] }[] = []
  const run = (field: string, values: readonly RowValue[]): CellRefusal | null => {
    given.push({ field, values: values.map((v) => ({ id: v.id, value: v.value })) })
    return null
  }
  const w = mount(RecordTable, { props: { kind: PARTS, rows: rows(), units: UNITS, run, optionsOf: () => STOCKS, onOpen: () => {}, ...more }, attachTo: document.body })
  return { w, given }
}
const cell = (w: VueWrapper, at: string) => w.find(`[data-cell="${at}"]`)
const shown = (w: VueWrapper) => w.findAll('[data-table-row]').map((r) => r.attributes('data-table-row'))
async function give(c: DOMWrapper<Element>, value: string): Promise<void> {
  ;(c.element as HTMLInputElement | HTMLSelectElement).value = value
  await c.trigger('change')
}
async function paste(c: DOMWrapper<Element>, text: string): Promise<void> {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', { value: { getData: (type: string) => (type === 'text/plain' ? text : '') } })
  c.element.dispatchEvent(event)
  await nextTick()
}

describe('a record table whose ids hold spaces', () => {
  it('keys and names each row by its id, and a press on the id opens that record', async () => {
    const { w } = table()
    expect(shown(w)).toEqual(IDS)
    expect(w.findAll('[data-table-open]').map((b) => b.text())).toEqual(IDS)
    expect(cell(w, 'HE 240 A:size').attributes('aria-label')).toBe('Size of the part of HE 240 A')
    await w.find('[data-table-open="HE 240 A"]').trigger('click')
    expect(w.emitted('open')).toEqual([['HE 240 A']])
  })

  it('finds a row by its whole id, by part of it, and in any case', async () => {
    const { w } = table()
    for (const [query, found] of [['HE 220 A', ['HE 220 A']], ['he 2', ['HE 220 A', 'HE 240 A']], [' IPE 300 ', ['IPE 300']], ['HE220A', []]] as const) {
      await w.setProps({ query })
      expect({ query, rows: shown(w) }).toEqual({ query, rows: found })
    }
  })

  it('gives a change made in a ticked row to every ticked row, by their ids', async () => {
    const { w, given } = table()
    for (const id of ['HE 220 A', 'IPE 300']) await w.find(`[data-table-tick="${id}"]`).trigger('click')
    await give(cell(w, 'HE 220 A:made'), 'mill')
    expect(given).toEqual([{ field: 'made', values: [{ id: 'HE 220 A', value: 'mill' }, { id: 'IPE 300', value: 'mill' }] }])
  })

  it('gives lines pasted down a column to the rows from there down, by their ids', async () => {
    const { w, given } = table()
    await paste(cell(w, 'HE 240 A:made'), 'one\ntwo')
    expect(given).toEqual([{ field: 'made', values: [{ id: 'HE 240 A', value: 'one' }, { id: 'IPE 300', value: 'two' }] }])
  })

  it('offers and gives a record whose id holds spaces as a choice', async () => {
    const { w, given } = table()
    const select = cell(w, 'IPE 300:stock')
    expect([...(select.element as HTMLSelectElement).options].map((o) => o.value)).toEqual(expect.arrayContaining(STOCKS))
    await give(select, 'S 275')
    expect(given).toEqual([{ field: 'stock', values: [{ id: 'IPE 300', value: 'S 275' }] }])
  })
})
