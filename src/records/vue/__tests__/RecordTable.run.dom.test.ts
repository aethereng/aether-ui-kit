// What a record table gives the app's `run` beside the field and the values: the column the change was made in, so that
// where the cell is one number of a vector the app knows its axis and can name it in its words.
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { enableAutoUnmount, mount, type DOMWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import type { CellRefusal, Row, RowValue, TableColumn } from '../../core'
import { PARTS, UNITS, row } from '../../core/__tests__/toy'
import type { Json } from '../../../verbs'

enableAutoUnmount(afterEach)

const parts = (): Row[] => [row('p1', { size: 0.01, stock: 's1', at: [1, 2, 3] }), row('p2', { size: 0.02, stock: 's2', at: [0, 0, 0] })]
type Given = { field: string; values: { id: string; value: Json }[]; column: Pick<TableColumn, 'key' | 'label' | 'axis'> | undefined }
/** A table whose `run` notes what it is given and answers with `answer`. */
function table(answer: (column: TableColumn | undefined) => CellRefusal | null = () => null) {
  const given: Given[] = []
  const run = (field: string, values: readonly RowValue[], column?: TableColumn) => {
    given.push({ field, values: values.map((v) => ({ id: v.id, value: v.value })), column: column && { key: column.key, label: column.label, axis: column.axis } })
    return answer(column)
  }
  const w = mount(RecordTable, { props: { kind: PARTS, rows: parts(), units: UNITS, run }, attachTo: document.body })
  return { w, given }
}
async function give(c: DOMWrapper<Element>, value: string): Promise<void> {
  ;(c.element as HTMLInputElement).value = value
  await c.trigger('change')
}
async function paste(c: DOMWrapper<Element>, text: string): Promise<void> {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', { value: { getData: (type: string) => (type === 'text/plain' ? text : '') } })
  c.element.dispatchEvent(event)
  await nextTick()
}

describe("the app's run", () => {
  it("is given the column of a vector's number, its axis and its label beside the field, and the whole vector", async () => {
    const { w, given } = table()
    await give(w.find('[data-cell="p1:at.y"]'), '5')
    expect(given.map((g) => [g.field, g.values]), 'the field and the values as they were').toEqual([['at', [{ id: 'p1', value: [1, 0.005, 3] }]]])
    expect(given.map((g) => g.column)).toEqual([{ key: 'at.y', label: 'Place y', axis: 1 }])
  })

  it("is given the column of a vector's number for lines pasted down it", async () => {
    const { w, given } = table()
    await paste(w.find('[data-cell="p1:at.z"]'), '7\n8')
    expect(given).toEqual([
      {
        field: 'at',
        values: [
          { id: 'p1', value: [1, 2, 0.007] },
          { id: 'p2', value: [0, 0, 0.008] },
        ],
        column: { key: 'at.z', label: 'Place z', axis: 2 },
      },
    ])
  })

  it('can name the axis in its refusal, which the table shows beside the cell', async () => {
    const { w } = table((column) => (column?.axis === undefined ? null : { row: 'p1', words: `${column.label} is 0 or more` }))
    await give(w.find('[data-cell="p1:at.z"]'), '-5')
    expect(w.find('[data-cell="p1:at.z"]').element.closest('td')!.querySelector('[data-cell-issue]')?.textContent?.trim()).toBe('Place z is 0 or more')
  })

  it('is given the column of a plain number with no axis, its field and values as they were', async () => {
    const { w, given } = table()
    await give(w.find('[data-cell="p1:size"]'), '30')
    expect(given.map((g) => [g.field, g.values]), 'the field and the values as they were').toEqual([['size', [{ id: 'p1', value: 0.03 }]]])
    expect(given.map((g) => g.column)).toEqual([{ key: 'size', label: 'Size of the part', axis: undefined }])
  })
})
