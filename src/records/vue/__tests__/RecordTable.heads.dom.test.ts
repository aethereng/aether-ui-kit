// The heads and ids of a record table: the Id column's head the app may name (`idHead`); an id that is a button where the
// app listens for `open` and plain text, out of the tab order, where it does not; and heads held to one line
// (`wrapHeads` false), a head its line cuts drawn with an ellipsis and its whole words in a tooltip the keyboard reaches.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import { headTip } from '../tableHeads'
import type { KindDecl, Row } from '../../core'
import { PARTS, UNITS, row } from '../../core/__tests__/toy'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

enableAutoUnmount(afterEach)

const LONG = 'Formulation of the element, as the solver names it'
const MEMBERS: KindDecl = {
  name: 'members',
  word: 'member',
  fields: {
    ends: { schema: { type: 'string' }, label: 'Ends' },
    size: PARTS.fields.size!,
    formulation: { schema: { type: 'string' }, optional: true, label: LONG },
    load: { schema: { type: 'number' }, optional: true, label: 'Load carried along the whole of its length', quantity: 'force' },
  },
}
const members = (): Row[] => [row('col1', { ends: 'b1, t1', size: 0.3 }), row('beam', { ends: 't1, t2', size: 0.2, load: 2000 })]
function table(more: Record<string, unknown> = {}): VueWrapper {
  return mount(RecordTable, { props: { kind: MEMBERS, rows: members(), units: UNITS, run: () => null, ...more }, attachTo: document.body })
}
const idOf = (w: VueWrapper, id: string) => w.find(`[data-table-row="${id}"] th`)
const headOf = (w: VueWrapper, key: string) => w.find(`thead th[data-column="${key}"]`)
/** A head's words as drawn, without those of its tooltip. */
function wordsOf(el: Element): string {
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('[role="tooltip"]').forEach((t) => t.remove())
  return copy.textContent!.trim()
}
const tipIn = (el: Element) => el.querySelector('[role="tooltip"]')?.textContent?.trim() ?? null

describe('the head of the column of ids', () => {
  it("heads it with the app's words, fixed and on one line as before", () => {
    const head = table({ idHead: 'Member' }).find('thead .aether-record-table__idhead')
    expect([head.text(), head.attributes('scope')]).toEqual(['Member', 'col'])
  })

  it('heads it Id where the app names none', () => {
    expect(table().find('thead .aether-record-table__idhead').text()).toBe('Id')
  })
})

describe('the id of a row', () => {
  it('draws each id as plain text where the app does not listen for open: a head of a row, and no tab stop', () => {
    for (const w of [table(), table({ editable: false })]) {
      const id = idOf(w, 'col1')
      expect([id.attributes('scope'), wordsOf(id.element), id.findAll('button, a, input, [tabindex]').length]).toEqual(['row', 'col1', 0])
      expect(w.findAll('[data-table-open]').length).toBe(0)
    }
  })

  it('draws each id as a button that opens its record where the app listens for open', async () => {
    const onOpen = vi.fn()
    const w = table({ onOpen })
    const id = idOf(w, 'beam')
    expect([id.attributes('scope'), id.find('button').attributes('type'), id.find('button').text()]).toEqual(['row', 'button', 'beam'])
    await id.find('button').trigger('click')
    expect([onOpen.mock.calls, w.emitted('open')]).toEqual([[['beam']], [['beam']]])
  })

  it("sets a plain id in the row's ink at 600, and the id that opens keeps its link look", () => {
    const sheet = stylesOf('records/vue/RecordTable.vue')
    expect(declared(sheet, '.aether-record-table__id')['font-weight']).toBe('600')
    const open = declared(sheet, '.aether-record-table__open')
    expect([open['font-weight'], open['text-decoration'], open.color]).toEqual(['600', 'underline', 'inherit'])
  })
})

describe('heads held to one line', () => {
  it('wraps heads at their words by default, as before', () => {
    const w = table()
    expect(w.classes()).not.toContain('aether-record-table--one-line')
    expect(w.findAll('.aether-record-table__headline').length).toBe(0)
    expect([wordsOf(headOf(w, 'formulation').element), tipIn(headOf(w, 'formulation').element)]).toEqual([LONG, null])
    expect(declared(stylesOf('records/vue/RecordTable.vue'), '.aether-record-table__table thead th')['white-space']).toBe('normal')
  })

  it('holds each head to one line, and draws one its line cuts as a term the keyboard reaches, its tooltip the label and unit', () => {
    const w = table({ wrapHeads: false })
    expect(w.classes()).toContain('aether-record-table--one-line')
    const cut = (key: string) => headOf(w, key).find('.aether-record-table__headline')
    expect([cut('formulation').attributes('tabindex'), tipIn(headOf(w, 'formulation').element)]).toEqual(['0', LONG])
    expect([wordsOf(cut('load').element), tipIn(headOf(w, 'load').element)]).toEqual(['Load carried along the whole of its length (kN)', 'Load carried along the whole of its length (kN)'])
    // A head that fits is not cut: a plain one has no tooltip and no tab stop, and a short one keeps the label as its tooltip.
    expect([cut('ends').exists(), tipIn(headOf(w, 'ends').element), headOf(w, 'ends').findAll('[tabindex]').length]).toEqual([false, null, 0])
    expect([cut('size').exists(), wordsOf(headOf(w, 'size').element), tipIn(headOf(w, 'size').element)]).toEqual([false, 'Size (mm)', 'Size of the part'])
  })

  it('sets one-line heads with no wrap, and a cut head as a box cut with an ellipsis at 200px', () => {
    const sheet = stylesOf('records/vue/RecordTable.vue')
    expect(declared(sheet, '.aether-record-table--one-line .aether-record-table__table thead th')['white-space']).toBe('nowrap')
    const cut = declared(sheet, '.aether-record-table__table thead :deep(.aether-record-table__headline)')
    expect([cut.display, cut['max-width'], cut.overflow, cut['text-overflow']]).toEqual(['inline-block', '200px', 'hidden', 'ellipsis'])
  })
})

describe("a head's tooltip", () => {
  const measure = (text: string) => text.length * 8
  it('gives a cut head its label and unit, and only where heads are held to one line', () => {
    const load = { head: 'Load carried along the whole of its length', label: 'Load carried along the whole of its length' }
    expect(headTip(load, 'kN', true, measure)).toEqual({ tip: 'Load carried along the whole of its length (kN)', cut: true })
    expect(headTip(load, 'kN', false, measure)).toEqual({ tip: undefined, cut: false })
  })

  it("gives a short head the field's label, and a head that says it all none", () => {
    expect(headTip({ head: 'Size', label: 'Size of the part' }, 'mm', true, measure)).toEqual({ tip: 'Size of the part', cut: false })
    expect(headTip({ head: 'Ends', label: 'Ends' }, '', true, measure)).toEqual({ tip: undefined, cut: false })
  })
})
