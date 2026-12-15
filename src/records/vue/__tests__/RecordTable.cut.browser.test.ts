// @vitest-environment node
// A RecordTable that shows rows only, mounted live in a browser: a text its column cuts is drawn in a Tooltip that holds it
// whole, and it sits on the middle of its row as every text that fits does. The Tooltip's anchor draws no box, so the cell's
// rule that sets its parts on the middle has to reach through it to the text; when it did not, a cut text sat on the line's
// baseline, about 2.5px above the rest of its row. See browserPage.ts in controls/vue for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from '../../../controls/vue/__tests__/browserPage'

/** A free text and a choice's words, each too long for its column in the first row and short in the second, beside a number
 *  and a flag that always fit. */
const ENTRY = `
import { createApp, h } from 'vue'
import RecordTable from '${partPath('../../records/vue/RecordTable.vue')}'
const KIND = { name: 'stocks', word: 'stock', fields: {
  grade: { schema: { type: 'string' }, label: 'Grade' },
  coat: { schema: { enum: ['zinc', 'paint'] }, label: 'Coat', options: [
    { value: 'zinc', label: 'Galvanised' },
    { value: 'paint', label: 'Painted in two coats of red oxide and one of grey gloss' },
  ] },
  size: { schema: { type: 'number' }, label: 'Size' },
  kept: { schema: { type: 'boolean' }, label: 'Kept' },
} }
const rows = [
  { id: 'r1', record: { grade: 'A grade written out at length, past the ceiling of its column', coat: 'paint', size: 4, kept: true } },
  { id: 'r2', record: { grade: 'S355', coat: 'zinc', size: 5, kept: false } },
]
createApp({ render: () => h('div', { style: 'height: 400px; width: 900px; display: flex; flex-direction: column' }, [h(RecordTable, { kind: KIND, rows })]) }).mount('#app')
`
type Cell = { cut: boolean; mid: number }
/** In the page: each cell's text, whether a Tooltip holds it, and its box's middle as an offset from its row's middle. */
const READ = `Object.fromEntries([...document.querySelectorAll('[data-table-row] [data-cell]')].map((e) => {
  const b = e.getBoundingClientRect(), r = e.closest('tr').getBoundingClientRect()
  return [e.dataset.cell, { cut: e.parentElement.classList.contains('aether-tooltip__anchor'), mid: b.top + b.height / 2 - (r.top + r.height / 2) }] }))`

describe('a RecordTable that shows rows only, mounted in a browser', () => {
  let cells: Record<string, Cell>
  beforeAll(async () => {
    cells = (await withPage(await bundle(ENTRY, 'aether-record-table'), (page) => page.evaluate(READ))) as Record<string, Cell>
  }, 60000)

  it('draws the long free text and the long choice of the first row in a tooltip, and nothing else', () => {
    expect(Object.entries(cells).filter(([, c]) => c.cut).map(([at]) => at)).toEqual(['r1:grade', 'r1:coat'])
  })

  it('sets a cut text on the middle of its row, level with the uncut text beside it', () => {
    const level = cells['r1:kept']!.mid
    expect(Math.abs(cells['r1:grade']!.mid - level)).toBeLessThan(0.25)
    expect(Math.abs(cells['r1:coat']!.mid - level)).toBeLessThan(0.25)
  })

  it('leaves every text that fits on the middle of its row, as before', () => {
    for (const at of ['r1:size', 'r1:kept', 'r2:grade', 'r2:coat', 'r2:size', 'r2:kept']) expect(Math.abs(cells[at]!.mid), at).toBeLessThan(0.5)
  })
})
