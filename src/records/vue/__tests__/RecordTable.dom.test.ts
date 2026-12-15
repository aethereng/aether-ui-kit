// The records of a toy kind as a table: what each cell shows, what a cell left or Enter gives the app's `run`, a change
// to ticked rows and a paste going to every row or to none, and the refusals shown beside the cell.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import RecordTable from '../RecordTable.vue'
import { tableColumns, type CellRefusal, type KindDecl, type Row, type RowValue, type TableColumn } from '../../core'
import { FIXINGS, PARTS, SHELVES, STOCKS, UNITS, row } from '../../core/__tests__/toy'
import type { Json } from '../../../verbs'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

type Run = (field: string, values: readonly RowValue[]) => CellRefusal | null
const parts = (): Row[] => [
  row('p1', { size: 0.01, stock: 's1', finish: 'raw', at: [1, 2, 3], made: 'Ann', kept: true, sides: ['top'] }),
  row('p2', { size: 0.02, stock: 's2', at: [0, 0, 0] }),
  row('p3', { size: 0.03, stock: 's1', at: [0, 0, 0] }),
]
const optionsOf = (c: TableColumn): readonly string[] => (c.ref === 'stocks' ? ['s1', 's2'] : (c.values ?? []))

/** A table over the rows, whose `run` takes every change unless it is given one that refuses. */
function table(kind: KindDecl, rows: Row[], more: Record<string, unknown> = {}) {
  const runs: { field: string; values: { id: string; value: Json }[] }[] = []
  const { answer = null, ...props } = more as { answer?: CellRefusal | null }
  const run: Run = (field, values) => {
    runs.push({ field, values: values.map((v) => ({ id: v.id, value: v.value })) })
    return answer
  }
  const w = mount(RecordTable, { props: { kind, rows, units: UNITS, run, optionsOf, ...props }, attachTo: document.body })
  return { w, runs }
}
const cell = (w: VueWrapper, at: string) => w.find(`[data-cell="${at}"]`)
/** The words of the kit's Tooltip in an element; undefined where it holds none. */
const tipIn = (el: Element) => el.querySelector('[role="tooltip"]')?.textContent?.trim()
/** The words of the tooltip of a cell, which is in the cell's td. */
const tipOf = (w: VueWrapper, at: string) => tipIn(cell(w, at).element.closest('td')!)
/** An element's words as drawn, without those of a tooltip in it. */
function wordsOf(el: Element): string {
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('[role="tooltip"]').forEach((t) => t.remove())
  return copy.textContent!.trim()
}
const valueOf = (w: VueWrapper, at: string) => (cell(w, at).element as HTMLInputElement).value
/** Types a value into a cell and leaves it. */
async function give(c: DOMWrapper<Element>, value: string): Promise<void> {
  ;(c.element as HTMLInputElement | HTMLSelectElement).value = value
  await c.trigger('change')
}
const issueOf = (w: VueWrapper, at: string) => cell(w, at).element.closest('td')!.querySelector('[data-cell-issue]')?.textContent ?? null
async function tick(w: VueWrapper, ...ids: string[]): Promise<void> {
  for (const id of ids) await w.find(`[data-table-tick="${id}"]`).trigger('click')
}
/** A paste of text into a cell, as the browser hands it to the page; whether the table took it from the browser. */
async function paste(c: DOMWrapper<Element>, text: string): Promise<boolean> {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', { value: { getData: (type: string) => (type === 'text/plain' ? text : '') } })
  c.element.dispatchEvent(event)
  await nextTick()
  return event.defaultPrevented
}

/** jsdom's own clientHeight, which sits on Element and not here; sized() lays a getter over it until the test ends. */
const OWN_HEIGHT = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight')
/**
 * Every box reads 400px high until the test ends, so the table measures a screen. A plain getter: vi.spyOn would hold each
 * element it is read on until the file ends (vitest keeps every spy it makes), and with it each table drawn.
 */
function sized(): void {
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 })
}

afterEach(() => {
  if (OWN_HEIGHT === undefined) delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight
  else Object.defineProperty(HTMLElement.prototype, 'clientHeight', OWN_HEIGHT)
  document.body.innerHTML = ''
})
// Every table a test mounts is unmounted after it, so a table of 500 rows does not stay in memory for the rest of the file.
enableAutoUnmount(afterEach)

describe('RecordTable, many rows', () => {
  const many = (n: number): Row[] => Array.from({ length: n }, (_, i) => row(`p${i}`, { size: 0.01, stock: 's1', at: [0, 0, 0] }))
  const ids = (w: VueWrapper): string[] => w.findAll('[data-table-row]').map((r) => (r.element as HTMLElement).dataset.tableRow!)
  it('draws every row below the count that needs a window', () => {
    // The count alone decides the window, so a kind of four columns draws the 99 rows: those of PARTS took 14 a row.
    const w = table(STOCKS, Array.from({ length: 99 }, (_, i) => row(`p${i}`, { grade: 'S355' }))).w
    expect(ids(w)).toHaveLength(99)
    expect(w.find('[data-table-gap]').exists()).toBe(false)
  })
  it('draws a window from the count that needs one', async () => {
    sized()
    const w = table(PARTS, many(100)).w
    await nextTick()
    expect(ids(w)).toHaveLength(20)
    expect(w.find('[data-table-gap]').exists()).toBe(true)
    w.unmount()
  })
  it('draws the rows in sight and a screenful each side, the rest a gap of their height', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    expect(ids(w)[0]).toBe('p0')
    expect(ids(w)).toHaveLength(20)
    expect((w.find('[data-table-gap]').element as HTMLElement).style.height).toBe(`${480 * 40}px`)
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 4000
    await box.trigger('scroll')
    expect(ids(w)).toContain('p100')
    expect(ids(w)).not.toContain('p0')
    expect(w.findAll('[data-table-gap]')).toHaveLength(2)
    expect((w.find('[data-table-gap]').element as HTMLElement).style.height).toBe(`${Number(ids(w)[0]!.slice(1)) * 40}px`)
    w.unmount()
  })
  it('counts every row for assistive technology, and gives each drawn row its place', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    expect(w.find('table').attributes('aria-rowcount')).toBe('501')
    expect(w.find('[data-table-row="p3"]').attributes('aria-rowindex')).toBe('5')
  })
  it('ticks every row with Tick every row, those not drawn among them', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    await w.find('[data-table-tick-all]').trigger('click')
    const ticked = w.emitted('update:ticked')!.at(-1)![0] as ReadonlySet<string>
    expect(ticked.size).toBe(500)
    expect(ticked.has('p499')).toBe(true)
  })
  it('draws a row opened far down', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    expect(ids(w)).not.toContain('p300')
    await w.setProps({ openId: 'p300' })
    await nextTick()
    expect(ids(w)).toContain('p300')
  })
  it('centres a row opened far down', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    await w.setProps({ openId: 'p300' })
    await nextTick()
    expect(w.find('.aether-record-table').element.scrollTop).toBe(300 * 40 - 200)
    w.unmount()
  })
  it('draws and scrolls to a row open before the table is there', async () => {
    sized()
    const w = table(PARTS, many(500), { openId: 'p300' }).w
    await nextTick()
    await nextTick()
    expect(ids(w)).toContain('p300')
    expect(w.find('.aether-record-table').element.scrollTop).toBe(300 * 40 - 200)
    w.unmount()
  })
  it('draws the last rows at the end of the list, and no gap below them', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 500 * 40 - 400
    await box.trigger('scroll')
    expect(ids(w).at(-1)).toBe('p499')
    expect(w.findAll('[data-table-gap]')).toHaveLength(1)
    expect((w.find('[data-table-gap]').element as HTMLElement).style.height).toBe(`${Number(ids(w)[0]!.slice(1)) * 40}px`)
    w.unmount()
  })
  it('draws the last rows where a shorter list does not reach the place scrolled to', async () => {
    sized()
    const w = table(PARTS, many(500)).w
    await nextTick()
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 16000
    await box.trigger('scroll')
    await w.setProps({ rows: many(200) })
    expect(ids(w)).toContain('p199')
    w.unmount()
  })
  it('draws the rows at the place a short list has reached when a row makes it long', async () => {
    sized()
    const w = table(PARTS, many(99)).w
    await nextTick()
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 3000
    await box.trigger('scroll')
    await w.setProps({ rows: many(100) })
    expect(ids(w)).toContain('p75')
    w.unmount()
  })
  it('draws the rows at the place reached when a short list is swapped for a long one', async () => {
    sized()
    const w = table(PARTS, many(50)).w
    await nextTick()
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 1600
    await box.trigger('scroll')
    await w.setProps({ rows: many(800) })
    expect(ids(w)).toContain('p40')
    w.unmount()
  })
  it('keeps what is typed in a cell through a scroll that moves the drawn rows, and gives it when the cell is left', async () => {
    sized()
    const { w, runs } = table(PARTS, many(500))
    await nextTick()
    const cell = w.find('[data-cell="p2:size"]')
    const input = cell.element as HTMLInputElement
    input.focus()
    input.value = '0.05'
    await cell.trigger('input')
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 40
    await box.trigger('scroll')
    expect(input.value, 'a scroll inside the drawn rows').toBe('0.05')
    box.element.scrollTop = 8 * 40
    await box.trigger('scroll')
    expect(w.find('[data-table-row="p0"]').exists() && input.value, 'a scroll that moves them').toBe('0.05')
    await cell.trigger('change')
    await cell.trigger('blur')
    expect(runs.map((r) => r.values[0]!.id)).toEqual(['p2'])
    w.unmount()
  })
  it('draws nothing for a scroll inside the drawn rows', async () => {
    sized()
    // a choice cell asks for its options at each draw
    const asked = vi.fn(optionsOf)
    const w = table(PARTS, many(500), { optionsOf: asked }).w
    await nextTick()
    const box = w.find('.aether-record-table')
    const before = asked.mock.calls.length
    box.element.scrollTop = 40
    await box.trigger('scroll')
    await nextTick()
    expect(asked.mock.calls.length).toBe(before)
    box.element.scrollTop = 8 * 40
    await box.trigger('scroll')
    await nextTick()
    expect(asked.mock.calls.length, 'a scroll that moves them draws').toBeGreaterThan(before)
    w.unmount()
  })
  it('leaves a focused cell scrolled up out of the drawn rows, which gives what is typed in it', async () => {
    sized()
    const { w, runs } = table(PARTS, many(500))
    await nextTick()
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 8000
    await box.trigger('scroll')
    const input = w.find('[data-cell="p200:size"]').element as HTMLInputElement
    input.focus()
    input.value = '0.05'
    input.addEventListener('blur', () => input.dispatchEvent(new Event('change', { bubbles: true })), { once: true })
    box.element.scrollTop = 0
    await box.trigger('scroll')
    expect(runs.map((r) => r.values[0]!.id)).toEqual(['p200'])
    w.unmount()
  })
  it('leaves a focused cell scrolled out of the drawn rows, which gives what is typed in it', async () => {
    sized()
    const { w, runs } = table(PARTS, many(500))
    await nextTick()
    const cell = w.find('[data-cell="p1:size"]')
    const input = cell.element as HTMLInputElement
    input.focus()
    input.value = '0.05'
    input.addEventListener('blur', () => input.dispatchEvent(new Event('change', { bubbles: true })), { once: true })
    const box = w.find('.aether-record-table')
    box.element.scrollTop = 8000
    await box.trigger('scroll')
    expect(runs.map((r) => r.values[0]!.id)).toEqual(['p1'])
    w.unmount()
  })
})

describe('what is typed in a cell and not yet given', () => {
  const many = (n: number): Row[] => Array.from({ length: n }, (_, i) => row(`p${i}`, { size: 0.01, stock: 's1', at: [0, 0, 0] }))
  async function type(w: VueWrapper, at: string, text: string): Promise<void> {
    ;(cell(w, at).element as HTMLInputElement).value = text
    await cell(w, at).trigger('input')
  }
  /** Draws the rows again, which puts a cell back on the value it is given. */
  const redraw = (w: VueWrapper, rows: Row[]) => w.setProps({ rows })

  describe('draws nothing as it is typed', () => {
    /** A table counting how often any component in it is drawn again, and how often a row asks for a choice's options. */
    function counted(n: number) {
      const count = { draws: 0, asked: 0 }
      const w = mount(RecordTable, {
        props: {
          kind: PARTS,
          rows: many(n),
          units: UNITS,
          run: () => null,
          optionsOf: (c: TableColumn) => {
            count.asked++
            return optionsOf(c)
          },
        },
        attachTo: document.body,
        global: {
          mixins: [
            {
              updated() {
                count.draws++
              },
            },
          ],
        },
      })
      return { w, count }
    }

    it.each([5, 60])('at %s rows', async (n) => {
      const { w, count } = counted(n)
      await nextTick()
      count.draws = 0
      count.asked = 0
      for (const text of ['1', '12', '123']) await type(w, 'p2:size', text)
      expect(valueOf(w, 'p2:size')).toBe('123')
      expect(count).toEqual({ draws: 0, asked: 0 })
      w.unmount()
    })

    it('and the count sees the rows drawn again', async () => {
      const { w, count } = counted(5)
      await nextTick()
      count.draws = 0
      count.asked = 0
      await redraw(w, many(5))
      expect(count.asked).toBeGreaterThan(0)
      expect(count.draws).toBeGreaterThan(5)
      w.unmount()
    })
  })

  describe('goes, and the cell shows the record again,', () => {
    it('when the change is given as the cell is left', async () => {
      const { w, runs } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      expect(valueOf(w, 'p2:size'), 'precondition: held').toBe('99')
      await cell(w, 'p2:size').trigger('change')
      expect(runs.map((r) => r.field), 'given').toEqual(['size'])
      expect(valueOf(w, 'p2:size'), 'this run writes nothing back').toBe('20')
      await redraw(w, parts())
      expect(valueOf(w, 'p2:size')).toBe('20')
    })

    it('when the change is given by Enter', async () => {
      const { w, runs } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      await cell(w, 'p2:size').trigger('keydown', { key: 'Enter' })
      expect(runs.map((r) => r.field), 'given').toEqual(['size'])
      expect(valueOf(w, 'p2:size')).toBe('20')
    })

    it('when the cell is left with nothing given', async () => {
      const { w, runs } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      await cell(w, 'p2:size').trigger('blur')
      expect(valueOf(w, 'p2:size')).toBe('20')
      await redraw(w, parts())
      expect([valueOf(w, 'p2:size'), runs]).toEqual(['20', []])
    })

    it('when Escape is pressed, through the next draw too', async () => {
      const { w, runs } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      await cell(w, 'p2:size').trigger('keydown', { key: 'Escape' })
      expect(valueOf(w, 'p2:size')).toBe('20')
      await redraw(w, parts())
      expect([valueOf(w, 'p2:size'), runs]).toEqual(['20', []])
    })

    it('when Escape is pressed after a draw, and the cell is then left', async () => {
      const { w, runs } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      await redraw(w, parts())
      expect(valueOf(w, 'p2:size'), 'held through the draw').toBe('99')
      await cell(w, 'p2:size').trigger('keydown', { key: 'Escape' })
      await cell(w, 'p2:size').trigger('blur')
      await nextTick()
      expect([valueOf(w, 'p2:size'), runs]).toEqual(['20', []])
    })

    it('where a draw comes first, as a scroll that moves the rows brings', async () => {
      const { w } = table(PARTS, parts())
      await type(w, 'p2:size', '99')
      await redraw(w, parts())
      expect(valueOf(w, 'p2:size'), 'held through the draw').toBe('99')
      await cell(w, 'p2:size').trigger('blur')
      expect(valueOf(w, 'p2:size')).toBe('20')
    })
  })

  describe('goes with its cell, where the cell vanishes and is never left', () => {
    /** Types in a focused cell, and reports each blur it has, for the arm that needs none. */
    async function held(w: VueWrapper, at: string, text: string): Promise<() => number> {
      let blurs = 0
      const input = cell(w, at).element as HTMLInputElement
      input.addEventListener('blur', () => blurs++)
      input.focus()
      await type(w, at, text)
      return () => blurs
    }

    it('when its row goes and comes back', async () => {
      sized()
      const { w, runs } = table(PARTS, many(500))
      await nextTick()
      const blurs = await held(w, 'p2:size', '0.99')
      await redraw(w, many(500).filter((r) => r.id !== 'p2'))
      expect(cell(w, 'p2:size').exists(), 'precondition: the row is gone').toBe(false)
      expect(blurs(), 'precondition: the cell was not left').toBe(0)
      await redraw(w, many(500))
      expect([valueOf(w, 'p2:size'), runs]).toEqual([valueOf(w, 'p3:size'), []])
      w.unmount()
    })

    it('when the search hides its row and shows it again', async () => {
      const { w } = table(PARTS, parts())
      const blurs = await held(w, 'p2:size', '99')
      await w.setProps({ query: 'p1' })
      expect([cell(w, 'p2:size').exists(), blurs()], 'precondition: hidden, and not left').toEqual([false, 0])
      await w.setProps({ query: '' })
      expect(valueOf(w, 'p2:size')).toBe('20')
    })

    it('when the kind goes and comes back', async () => {
      const { w } = table(PARTS, parts())
      const blurs = await held(w, 'p2:size', '99')
      await w.setProps({ kind: SHELVES })
      expect([cell(w, 'p2:size').exists(), blurs()], 'precondition: gone, and not left').toEqual([false, 0])
      await w.setProps({ kind: PARTS })
      expect(valueOf(w, 'p2:size')).toBe('20')
    })

    it('when another kind draws a cell of the same row and field', async () => {
      const { w } = table(PARTS, parts())
      const blurs = await held(w, 'p2:size', '99')
      await w.setProps({ kind: { ...PARTS, name: 'others' } })
      expect([cell(w, 'p2:size').exists(), blurs()], 'precondition: drawn, and not left').toEqual([true, 0])
      expect(valueOf(w, 'p2:size')).toBe('20')
    })
  })
})

describe('RecordTable, a field declaring its words and options', () => {
  const stockOf = (w: VueWrapper, id: string): HTMLSelectElement => w.find(`[data-cell="${id}:stock"]`).element as HTMLSelectElement
  it('gives a blank the words a field declares for it', () => {
    const blanked: KindDecl = { ...PARTS, fields: { ...PARTS.fields, stock: { ...PARTS.fields.stock!, blank: 'any stock' } } }
    expect(stockOf(table(blanked, parts()).w, 'p1').options[0]!.text).toBe('any stock')
  })
  it('offers a row what optionsOf gives for that row, and its width reads every value', () => {
    const asked: (string | undefined)[] = []
    const w = table(PARTS, parts(), {
      optionsOf: (c: TableColumn, r?: Row) => {
        if (c.ref !== 'stocks') return c.values ?? []
        asked.push(r?.id)
        return r?.id === 'p2' ? ['s2'] : ['s1', 's2']
      },
    }).w
    expect([...stockOf(w, 'p2').options].map((o) => o.value)).toEqual(['', 's2'])
    expect([...stockOf(w, 'p1').options].map((o) => o.value)).toEqual(['', 's1', 's2'])
    expect(asked).toContain(undefined)
  })
  it('shows a choice in the groups its field declares, each with the values offered', () => {
    const groups = [
      { label: 'Near', options: [{ value: 's1', label: 'Stock one' }] },
      { label: 'Far', options: [{ value: 's9', label: 'Not offered' }] },
    ]
    const select = stockOf(table({ ...PARTS, fields: { ...PARTS.fields, stock: { ...PARTS.fields.stock!, groups } } }, parts()).w, 'p1')
    expect([...select.querySelectorAll('optgroup')].map((g) => g.label)).toEqual(['Near'])
    expect(select.querySelector('optgroup option')!.textContent!.trim()).toBe('Stock one')
    expect([...select.options].filter((o) => o.parentElement === select).map((o) => o.value)).toEqual(['', 's2'])
  })
  it('shows a text shown only in the words its field declares for the value', () => {
    const kind: KindDecl = { ...PARTS, fields: { ...PARTS.fields, finish: { ...PARTS.fields.finish!, control: 'summary', options: [{ value: 'raw', label: 'Left raw' }] } } }
    expect(table(kind, parts()).w.find('[data-cell="p1:finish"]').text()).toBe('Left raw')
  })
})

describe('what the table shows', () => {
  it('shows a row per record and a column per field, numbers in their unit, and the full label of a short head', () => {
    const { w } = table(PARTS, parts())
    expect(w.findAll('[data-table-row]').map((r) => r.attributes('data-table-row'))).toEqual(['p1', 'p2', 'p3'])
    const size = w.find('[data-column="size"]').element
    expect([wordsOf(size), tipIn(size), size.querySelector('[tabindex="0"]')?.textContent]).toEqual(['Size (mm)', 'Size of the part', 'Size'])
    expect(tipIn(w.find('[data-column="stock"]').element), 'a head that is the label').toBeUndefined()
    expect(['p1:size', 'p1:at.x', 'p1:at.z'].map((at) => valueOf(w, at))).toEqual(['10', '1000', '3000'])
    expect([...(cell(w, 'p1:stock').element as HTMLSelectElement).options].map((o) => [o.value, o.text])).toEqual([
      ['', '(choose)'],
      ['s1', 's1'],
      ['s2', 's2'],
    ])
    expect([(cell(w, 'p1:kept').element as HTMLInputElement).checked, (cell(w, 'p2:kept').element as HTMLInputElement).checked]).toEqual([true, false])
    expect([cell(w, 'p1:sides').element.tagName, cell(w, 'p1:sides').text(), tipOf(w, 'p1:sides')], 'a value no cell edits, which fits').toEqual([
      'SPAN',
      'top',
      undefined,
    ])
    expect([cell(w, 'p1:size').attributes('inputmode'), cell(w, 'p1:made').attributes('inputmode')], 'the keypad of a number').toEqual(['decimal', undefined])
    expect((cell(w, 'p1:sides').element as HTMLElement).style.maxWidth, 'a text no wider than the ceiling').toBe('200px')
  })

  it('edits a free text in its cell, or shows it as text where the app asks', async () => {
    const { w } = table(PARTS, parts())
    expect(cell(w, 'p1:made').element.tagName).toBe('INPUT')
    await w.setProps({ textEdited: false })
    expect([cell(w, 'p1:made').element.tagName, cell(w, 'p1:made').text()]).toEqual(['SPAN', 'Ann'])
    expect(cell(w, 'p1:size').element.tagName, 'a number is still edited').toBe('INPUT')
  })

  it('offers a choice in the words its field declares for each value', () => {
    const { w } = table(STOCKS, [row('s1', { grade: 'S355', coat: 'zinc' })], { optionsOf: (c: TableColumn) => c.values ?? [] })
    expect([...(cell(w, 's1:coat').element as HTMLSelectElement).options].map((o) => [o.value, o.text])).toEqual([
      ['', '(none)'],
      ['zinc', 'Galvanised steel'],
      ['paint', 'Painted in two coats of oxide'],
    ])
    const painted = table(STOCKS, [row('s2', { grade: 'S275', coat: 'paint' })], { optionsOf: (c: TableColumn) => c.values ?? [] }).w
    expect(tipOf(painted, 's2:coat'), 'a choice its column cuts: its words in full').toBe('Painted in two coats of oxide')
    expect(tipOf(w, 's1:coat'), 'a choice that fits: none').toBeUndefined()
  })

  it("shows a cell in its own unit where its row's variant gives the field another quantity than the head's", () => {
    const { w } = table(FIXINGS, [row('b1', { by: 'bolt', part: 'p1', load: 2000 }), row('w1', { by: 'weld', part: 's1', load: 3e6 })])
    expect(w.find('[data-column="load"]').text()).toBe('Load (kN)')
    expect([valueOf(w, 'b1:load'), valueOf(w, 'w1:load')]).toEqual(['2', '3'])
    const own = (at: string) => cell(w, at).element.parentElement!.querySelector('.aether-record-table__unit')?.textContent?.trim()
    expect([own('b1:load'), own('w1:load')]).toEqual([undefined, 'kN/mm'])
    expect(cell(w, 'b1:turns').exists() && !cell(w, 'w1:turns').exists(), 'a field its variant does not take has no cell').toBe(true)
  })

  it('sizes each column to what it holds, and gives a value its column cuts its whole text as its tooltip', async () => {
    const { w } = table(PARTS, [row('p1', { size: 0.01 }), row('p2', { size: -1.23456789012e-7 })])
    const width = (at: string) => Number.parseFloat((cell(w, at).element as HTMLElement).style.width)
    expect(valueOf(w, 'p2:size').length * 8 + 22, 'precondition: the long value passes the ceiling').toBeGreaterThan(160)
    expect([width('p1:size'), width('p1:at.x')], 'the ceiling; a column of no value at the floor').toEqual([160, 48])
    expect([tipOf(w, 'p1:size'), tipOf(w, 'p2:size')]).toEqual([undefined, valueOf(w, 'p2:size')])
    expect(width('p1:stock'), 'a choice of no value: its blank label, the padding and the arrow').toBe(Math.max(64, '(choose)'.length * 8 + 22 + 24))
    await w.setProps({ query: 'p1' })
    expect(width('p1:size'), 'sized over the rows shown').toBe(48)
  })

  const LONG = 'A maker whose name runs well past the column'
  const made = () => [row('p1', { size: 0.01, made: LONG }), row('p2', { size: 0.02, made: 'Ann' })]

  it('gives a text its ceiling cuts its whole words as its tooltip and a tab stop, and one that fits neither', () => {
    expect(LONG.length * 8, 'precondition: the long text passes the ceiling').toBeGreaterThan(200)
    const read = table(PARTS, made(), { editable: false }).w
    expect([tipOf(read, 'p1:made'), cell(read, 'p1:made').attributes('tabindex')], 'a text shown only, cut').toEqual([LONG, '0'])
    expect([tipOf(read, 'p2:made'), cell(read, 'p2:made').attributes('tabindex')], 'one that fits').toEqual([undefined, undefined])
    const shownOnly = table(PARTS, made(), { textEdited: false }).w
    expect([tipOf(shownOnly, 'p1:made'), tipOf(shownOnly, 'p2:made')], 'a text a table that takes changes shows only').toEqual([LONG, undefined])
    expect(cell(shownOnly, 'p1:made').attributes('tabindex')).toBe('0')
  })

  it('draws every hint in the kit Tooltip, and no element of the table carries a title', () => {
    const parts = [row('p1', { size: -1.23456789012e-7, made: LONG }), row('p2', { size: 0.01, made: 'Ann' })]
    const offered = { optionsOf: (c: TableColumn) => c.values ?? [] }
    const tables = [table(PARTS, parts).w, table(PARTS, parts, { textEdited: false }).w, table(PARTS, parts, { editable: false }).w]
    const stocks = table(STOCKS, [row('s1', { grade: 'S355', coat: 'paint' })], offered).w
    const tips = [tipIn(tables[0]!.find('[data-column="size"]').element), tipOf(tables[0]!, 'p1:size'), tipOf(tables[1]!, 'p1:made'), tipOf(tables[2]!, 'p1:made'), tipOf(stocks, 's1:coat')]
    expect(tips.every((t) => t !== undefined && t !== ''), 'precondition: a short head and a value cut at each kind of cell').toBe(true)
    expect([...tables, stocks].flatMap((w) => w.findAll('[title]').map((e) => e.element.outerHTML))).toEqual([])
  })

  it('keeps a focused cell as it was drawn while its value comes to be cut or to fit, so focus stays, and draws it anew once left', async () => {
    const offered = { optionsOf: (c: TableColumn) => c.values ?? [] }
    const coats = (s1: string, s2: string) => [row('s1', { grade: 'S355', coat: s1 }), row('s2', { grade: 'S275', coat: s2 })]
    const { w } = table(STOCKS, coats('zinc', 'zinc'), offered)
    const select = cell(w, 's1:coat').element as HTMLSelectElement
    select.focus()
    await give(cell(w, 's1:coat'), 'paint')
    await w.setProps({ rows: coats('paint', 'paint') })
    expect([cell(w, 's1:coat').element === select, document.activeElement === select, tipOf(w, 's1:coat')], 'the focused cell, cut').toEqual([true, true, undefined])
    expect(tipOf(w, 's2:coat'), 'a cell not focused: its tooltip at once').toBe('Painted in two coats of oxide')
    select.blur()
    await nextTick()
    expect(tipOf(w, 's1:coat'), 'the cell left').toBe('Painted in two coats of oxide')

    const cut = cell(w, 's2:coat').element as HTMLSelectElement
    cut.focus()
    await w.setProps({ rows: coats('zinc', 'zinc') })
    expect([cell(w, 's2:coat').element === cut, document.activeElement === cut, tipOf(w, 's2:coat')], 'the focused cell, fitting').toEqual([true, true, ''])
    expect(tipOf(w, 's1:coat'), 'a cell not focused: none at once').toBeUndefined()
    cut.blur()
    await nextTick()
    expect(tipOf(w, 's2:coat'), 'the cell left').toBeUndefined()
  })

  it('says so where it shows no row, in its own words or the words it is given', async () => {
    const { w } = table(PARTS, [])
    expect(w.find('.aether-record-table__none').text()).toBe('No part yet.')
    await w.setProps({ rows: parts(), query: 'zz' })
    expect(w.find('.aether-record-table__none').text()).toBe('No part matches “zz”.')
    await w.setProps({ empty: 'Nothing here' })
    expect(w.find('.aether-record-table__none').text()).toBe('Nothing here')
    await w.setProps({ query: '' })
    expect(w.find('.aether-record-table__none').exists(), 'rows shown').toBe(false)
    const blank = table(PARTS, [], { query: '  ' }).w
    expect(blank.find('.aether-record-table__none').text(), 'a query of spaces').toBe('No part yet.')
    expect(blank.find('[data-table-tick-all]').attributes('aria-checked'), 'no row to tick').toBe('false')
  })
})

describe('a cell changed', () => {
  it('gives a number left to its row as the record stores it, once', async () => {
    const { w, runs } = table(PARTS, parts())
    await give(cell(w, 'p1:size'), '20')
    expect(runs).toEqual([{ field: 'size', values: [{ id: 'p1', value: 0.02 }] }])
    await give(cell(w, 'p2:size'), '20')
    await give(cell(w, 'p3:size'), '30')
    expect(runs.length, 'a cell left as it shows gives nothing').toBe(1)
  })

  it('gives a cell its value when Enter is pressed in it', async () => {
    const { w, runs } = table(PARTS, parts())
    ;(cell(w, 'p2:at.y').element as HTMLInputElement).value = '5'
    await cell(w, 'p2:at.y').trigger('keydown', { key: 'Enter' })
    expect(runs).toEqual([{ field: 'at', values: [{ id: 'p2', value: [0, 0.005, 0] }] }])
  })

  it('gives a choice and a flag as soon as they are chosen, and a free text trimmed', async () => {
    const { w, runs } = table(PARTS, parts())
    await cell(w, 'p2:stock').setValue('s1')
    await cell(w, 'p1:kept').setValue(false)
    await give(cell(w, 'p2:made'), ' Bea ')
    expect(runs).toEqual([
      { field: 'stock', values: [{ id: 'p2', value: 's1' }] },
      { field: 'kept', values: [{ id: 'p1', value: false }] },
      { field: 'made', values: [{ id: 'p2', value: 'Bea' }] },
    ])
  })

  it('takes no change where the table is not editable, nor in a field declared read only', async () => {
    const { w, runs } = table(SHELVES, [row('h1', { hung: 'wall', width: 1, held: 500 })], { editable: false })
    expect([cell(w, 'h1:width'), cell(w, 'h1:held')].map((c) => c.element.tagName), 'not editable: text, no field').toEqual(['SPAN', 'SPAN'])
    expect([await paste(cell(w, 'h1:width'), '1\n2'), runs], 'a paste where the table is not editable').toEqual([false, []])
    await w.setProps({ editable: true })
    const box = (at: string) => cell(w, at).element as HTMLInputElement
    expect(['h1:width', 'h1:held'].map((at) => [box(at).readOnly, box(at).disabled]), 'editable: the read-only field alone, and not disabled').toEqual([[false, false], [true, false]])
    const stock = table(STOCKS, [row('s1', { grade: 'S355', coat: 'zinc', mill: 'north', rolled: true })]).w
    const state = (at: string) => [cell(stock, at).attributes('aria-readonly') ?? null, (cell(stock, at).element as HTMLInputElement).disabled]
    expect(['s1:mill', 's1:rolled'].map(state), 'a read-only choice and flag, not disabled').toEqual([['true', false], ['true', false]])
    expect(['s1:grade', 's1:coat'].map(state), 'the positive arm').toEqual([[null, false], [null, false]])
    expect(await paste(cell(w, 'h1:held'), '1\n2')).toBe(true)
    expect([issueOf(w, 'h1:held'), runs], 'a paste into it').toEqual(['Weight held is read only', []])
  })

  it('takes no edit in a read-only cell, in a ticked row too: text left or Entered, another option, a press on its switch', async () => {
    const { w, runs } = table(SHELVES, [row('h1', { hung: 'wall', width: 1, held: 500 }), row('h2', { hung: 'wall', width: 1, held: 700 })])
    await tick(w, 'h1', 'h2')
    await give(cell(w, 'h1:held'), '9')
    await cell(w, 'h1:held').trigger('keydown', { key: 'Enter' })
    const stock = table(STOCKS, [row('s1', { grade: 'S355', coat: 'zinc', mill: 'north', rolled: true })])
    await give(cell(stock.w, 's1:mill'), 'south')
    await cell(stock.w, 's1:rolled').trigger('click')
    expect([runs, stock.runs, issueOf(w, 'h1:held')]).toEqual([[], [], null])
    expect([valueOf(stock.w, 's1:mill'), (cell(stock.w, 's1:rolled').element as HTMLInputElement).checked], 'the list and the switch as they were').toEqual(['north', true])
    await give(cell(w, 'h1:width'), '9')
    await give(cell(stock.w, 's1:coat'), 'paint')
    expect([...runs, ...stock.runs].map((r) => r.field), 'the positive arm: a field beside it takes the edit').toEqual(['width', 'coat'])
  })

  it('puts a cell back as the record holds it when Escape is pressed, its refusal with it', async () => {
    const { w, runs } = table(PARTS, parts())
    ;(cell(w, 'p2:size').element as HTMLInputElement).value = '99'
    await cell(w, 'p2:size').trigger('keydown', { key: 'Escape' })
    await cell(w, 'p2:size').trigger('change')
    expect([valueOf(w, 'p2:size'), runs], 'typed and not left').toEqual(['20', []])
    await give(cell(w, 'p1:size'), 'ten')
    expect(issueOf(w, 'p1:size')).toBe('Number only')
    expect(cell(w, 'p1:size').attributes('aria-invalid')).toBe('true')
    await cell(w, 'p1:size').trigger('keydown', { key: 'Escape' })
    expect([valueOf(w, 'p1:size'), issueOf(w, 'p1:size'), cell(w, 'p1:size').attributes('aria-invalid')]).toEqual(['10', null, undefined])
  })

  it('leaves an Escape that is composing to the input method, and the text and the refusal stay', async () => {
    const composing = () => new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true })
    expect(composing().isComposing, 'precondition: the event is composing').toBe(true)
    const { w } = table(PARTS, parts())
    ;(cell(w, 'p2:size').element as HTMLInputElement).value = '99'
    await cell(w, 'p2:size').trigger('input')
    cell(w, 'p2:size').element.dispatchEvent(composing())
    await nextTick()
    expect(valueOf(w, 'p2:size')).toBe('99')
    await w.setProps({ rows: parts() })
    expect(valueOf(w, 'p2:size'), 'still held through a draw').toBe('99')
    await cell(w, 'p2:size').trigger('keydown', { key: 'Escape' })
    expect(valueOf(w, 'p2:size'), 'the same key with no composing').toBe('20')

    await give(cell(w, 'p1:size'), 'ten')
    cell(w, 'p1:size').element.dispatchEvent(composing())
    await nextTick()
    expect(issueOf(w, 'p1:size')).toBe('Number only')
  })

  it("takes a cell's change after a refusal of it, and the refusal goes", async () => {
    const { w, runs } = table(PARTS, parts())
    await give(cell(w, 'p1:size'), 'ten')
    expect([issueOf(w, 'p1:size'), runs], 'precondition: refused').toEqual(['Number only', []])
    await give(cell(w, 'p1:size'), '20')
    expect([issueOf(w, 'p1:size'), runs.length]).toEqual([null, 1])
  })

  it("shows the app's refusal beside the cell, naming the row where the change was to several", async () => {
    const { w } = table(PARTS, parts(), { answer: { row: 'p2', words: 'Too large' } })
    await give(cell(w, 'p1:size'), '99')
    expect(issueOf(w, 'p1:size')).toBe('Too large')
    expect(w.findAll('[data-cell-issue]').length, 'beside that cell only').toBe(1)
    await tick(w, 'p1', 'p2')
    await give(cell(w, 'p1:size'), '98')
    expect(issueOf(w, 'p1:size')).toBe('Refused for p2: Too large')
  })
})

describe('rows ticked', () => {
  it('gives a change in a ticked row to every ticked row as one run, and one in a row not ticked to that row alone', async () => {
    const { w, runs } = table(PARTS, parts())
    await tick(w, 'p1', 'p3')
    expect([...((w.emitted('update:ticked')!.at(-1)![0] as Set<string>).values())]).toEqual(['p1', 'p3'])
    await give(cell(w, 'p3:size'), '5')
    await give(cell(w, 'p2:size'), '7')
    expect(runs).toEqual([
      { field: 'size', values: [{ id: 'p1', value: 0.005 }, { id: 'p3', value: 0.005 }] },
      { field: 'size', values: [{ id: 'p2', value: 0.007 }] },
    ])
    expect(w.findAll('.aether-record-table__row--ticked').map((r) => r.attributes('data-table-row'))).toEqual(['p1', 'p3'])
    await w.find('[data-table-tick="p3"]').trigger('click')
    expect([...(w.emitted('update:ticked')!.at(-1)![0] as Set<string>)], 'a row unticked').toEqual(['p1'])
  })

  it('ticks every row shown, and none', async () => {
    const { w } = table(PARTS, parts(), { query: 'p1' })
    await w.find('[data-table-tick-all]').trigger('click')
    expect([...(w.emitted('update:ticked')!.at(-1)![0] as Set<string>)]).toEqual(['p1'])
    await w.find('[data-table-tick-all]').trigger('click')
    expect([...(w.emitted('update:ticked')!.at(-1)![0] as Set<string>)]).toEqual([])
  })

  it('draws its ticks as checkboxes, the head partly on while some of the rows shown are ticked', async () => {
    const { w } = table(PARTS, parts())
    const head = () => w.find('[data-table-tick-all]')
    expect([head().attributes('role'), w.find('[data-table-tick="p1"]').attributes('role')]).toEqual(['checkbox', 'checkbox'])
    expect(head().attributes('aria-checked'), 'none ticked').toBe('false')
    await w.find('[data-table-tick="p2"]').trigger('click')
    expect([head().attributes('aria-checked'), w.find('[data-table-tick="p2"]').attributes('aria-checked')], 'some ticked').toEqual(['mixed', 'true'])
    await head().trigger('click')
    expect([...(w.emitted('update:ticked')!.at(-1)![0] as Set<string>)], 'a press on the head partly on').toEqual(['p1', 'p2', 'p3'])
    expect(head().attributes('aria-checked'), 'all ticked').toBe('true')
  })

  it('holds the rows the app ticks', async () => {
    const { w, runs } = table(PARTS, parts(), { ticked: new Set(['p1', 'p2']) })
    await give(cell(w, 'p2:size'), '4')
    expect(runs[0]!.values.map((v) => v.id)).toEqual(['p1', 'p2'])
  })

  it('refuses a change to ticked rows where the search hides one, naming it, and runs nothing', async () => {
    const { w, runs } = table(PARTS, parts(), { query: 'p2' })
    await w.setProps({ ticked: new Set(['p1', 'p2', 'p3']) })
    await give(cell(w, 'p2:size'), '4')
    expect([issueOf(w, 'p2:size'), runs]).toEqual(['Ticked and hidden by the search: p1, p3', []])
  })

  it('refuses a change to ticked rows where one takes no such field, or where their cells measure different quantities', async () => {
    const rows = [row('b1', { by: 'bolt', part: 'p1', load: 2000 }), row('w1', { by: 'weld', part: 's1', load: 3e6 }), row('g1', { by: 'glue' })]
    const { w, runs } = table(FIXINGS, rows, { ticked: new Set(['b1', 'g1']) })
    await give(cell(w, 'b1:load'), '4')
    expect(issueOf(w, 'b1:load')).toBe('No load in g1')
    await w.setProps({ ticked: new Set(['b1', 'w1']) })
    await give(cell(w, 'b1:load'), '4')
    expect([issueOf(w, 'b1:load'), runs]).toEqual(['Units differ: b1 kN, w1 kN/mm', []])
  })

  it('clears the rows ticked and the refusal shown when the table shows another kind', async () => {
    const { w } = table(PARTS, parts(), { ticked: new Set(['p1']) })
    await give(cell(w, 'p1:size'), 'ten')
    expect(w.findAll('[data-cell-issue]').length, 'precondition: a refusal shown').toBe(1)
    await w.setProps({ kind: STOCKS, rows: [row('s1', { grade: 'S355' })] })
    expect([...(w.emitted('update:ticked')!.at(-1)![0] as Set<string>)]).toEqual([])
    await w.setProps({ kind: PARTS, rows: parts(), ticked: new Set() })
    expect(w.findAll('[data-cell-issue]').length).toBe(0)
  })
})

describe('lines pasted into a cell', () => {
  it('gives one line to a row from that row down, as one run, and leaves one line to the browser', async () => {
    const { w, runs } = table(PARTS, parts())
    expect(await paste(cell(w, 'p2:at.z'), '1\n2\n')).toBe(true)
    expect(runs).toEqual([
      {
        field: 'at',
        values: [
          { id: 'p2', value: [0, 0, 0.001] },
          { id: 'p3', value: [0, 0, 0.002] },
        ],
      },
    ])
    expect(await paste(cell(w, 'p1:size'), '5'), 'one line').toBe(false)
    expect(runs.length).toBe(1)
  })

  it('refuses more lines than rows from there down, and a paste across a row the search hides', async () => {
    const rows = [row('a1', { size: 1 }), row('b2', { size: 2 }), row('a3', { size: 3 })]
    const { w, runs } = table(PARTS, rows)
    await paste(cell(w, 'b2:size'), '1\n2\n3')
    expect(issueOf(w, 'b2:size')).toBe('3 lines pasted, and 2 rows from here down')
    await w.setProps({ query: 'a' })
    await paste(cell(w, 'a1:size'), '1\n2')
    expect([issueOf(w, 'a1:size'), runs]).toEqual(['Hidden by the search: b2', []])
  })
})

describe('a table that shows rows only', () => {
  const STOCK = (): Row[] => [row('s1', { grade: 'S355', coat: 'zinc', mill: 'north', rolled: true }), row('s2', { grade: 'S275', rolled: false })]
  const stockOptions = (c: TableColumn) => c.values ?? []
  /** The same rows with no `run`: a table of results. */
  const bare = (kind: KindDecl, rows: Row[], more: Record<string, unknown> = {}) =>
    mount(RecordTable, { props: { kind, rows, units: UNITS, optionsOf: stockOptions, ...more }, attachTo: document.body })
  const fields = (w: VueWrapper) => w.findAll('tbody input, tbody select, tbody button:not([data-table-open]), tbody [role="switch"]').length
  const ticks = (w: VueWrapper) => w.findAll('[data-table-tick], [data-table-tick-all]').length

  it('shows each cell as its text where it has no run, or is not editable, and as a field where it takes changes', () => {
    const edit = table(STOCKS, STOCK(), { optionsOf: stockOptions }).w
    expect(fields(edit), 'the positive arm: a table that takes changes draws fields').toBeGreaterThan(0)
    for (const [name, w] of [
      ['no run', bare(STOCKS, STOCK())],
      ['editable false', table(STOCKS, STOCK(), { optionsOf: stockOptions, editable: false }).w],
      ['editable true and no run', bare(STOCKS, STOCK(), { editable: true })],
    ] as const) {
      expect([name, fields(w)]).toEqual([name, 0])
      expect([name, ['s1:grade', 's1:coat', 's1:rolled', 's2:rolled', 's2:coat'].map((at) => cell(w, at).text())]).toEqual([
        name,
        ['S355', 'Galvanised steel', 'yes', 'no', ''],
      ])
    }
  })

  it('shows a number as the field of a table that takes changes holds it, in the unit of its head', () => {
    const edit = table(PARTS, parts()).w
    const read = bare(PARTS, parts())
    expect(['p1:size', 'p2:size', 'p1:at.y'].map((at) => cell(read, at).text())).toEqual(['p1:size', 'p2:size', 'p1:at.y'].map((at) => valueOf(edit, at)))
    expect(valueOf(edit, 'p1:size'), 'precondition: a number that is not blank').not.toBe('')
  })

  it('has no tick column unless asked, and a table that takes changes has one unless asked not to', () => {
    const read = bare(STOCKS, STOCK())
    expect(ticks(read)).toBe(0)
    expect(read.find('thead th').classes()).toContain('aether-record-table__idhead')
    expect(read.find('[data-table-row="s1"] > *').element.tagName, 'Id first in the row').toBe('TH')
    expect(read.classes()).toContain('aether-record-table--no-ticks')
    expect(ticks(bare(STOCKS, STOCK(), { ticks: true })), 'asked for').toBe(3)
    expect(ticks(table(STOCKS, STOCK(), { optionsOf: stockOptions }).w), 'the positive arm: changes taken').toBe(3)
    expect(ticks(table(STOCKS, STOCK(), { optionsOf: stockOptions, ticks: false }).w), 'changes taken, asked for none').toBe(0)
  })

  it('does not mark a row ticked where there is no tick column', () => {
    const read = bare(STOCKS, STOCK(), { ticked: new Set(['s1']) })
    expect(read.find('[data-table-row="s1"]').classes()).not.toContain('aether-record-table__row--ticked')
    expect(bare(STOCKS, STOCK(), { ticked: new Set(['s1']), ticks: true }).find('[data-table-row="s1"]').classes(), 'with ticks').toContain(
      'aether-record-table__row--ticked',
    )
  })

  it('marks a number column to be set right, its head with it, and no other column, nor any in a table that takes changes', () => {
    const read = bare(PARTS, parts())
    const numbered = (w: VueWrapper, sel: string) => w.findAll(sel).filter((e) => e.classes('aether-record-table__number')).length
    const sizeAt = tableColumns(PARTS).findIndex((c) => c.key === 'size')
    expect(read.findAll('[data-table-row="p1"] td')[sizeAt]!.classes()).toContain('aether-record-table__number')
    expect(read.find('thead [data-column="size"]').classes()).toContain('aether-record-table__number')
    expect(read.find('thead [data-column="stock"]').classes()).not.toContain('aether-record-table__number')
    expect(numbered(read, 'thead th'), 'every number column, and nothing else').toBe(tableColumns(PARTS).filter((c) => c.kind === 'number').length)
    expect(numbered(table(PARTS, parts()).w, 'td, th'), 'a table that takes changes').toBe(0)
  })

  it('opens a record from its id', async () => {
    const read = bare(STOCKS, STOCK(), { onOpen: () => {} })
    await read.find('[data-table-open="s2"]').trigger('click')
    expect(read.emitted('open')).toEqual([['s2']])
  })
})

describe('the names a table is read by', () => {
  it('names every cell by its field and row, and every tick, and marks the heads of columns and rows', () => {
    const { w } = table(PARTS, parts(), { onOpen: () => {} })
    const edited = tableColumns(PARTS).filter((c) => c.kind !== 'text')
    expect(w.findAll('[data-table-row="p1"] [data-cell]:not(span)').map((c) => c.attributes('aria-label'))).toEqual(edited.map((c) => `${c.label} of p1`))
    expect([w.find('[data-table-tick="p1"]').attributes('aria-label'), w.find('[data-table-tick-all]').attributes('aria-label')]).toEqual(['Tick p1', 'Tick every row'])
    const heads = w.findAll('thead th')
    expect([heads.length, heads.every((h) => h.attributes('scope') === 'col'), heads[1]!.text()]).toEqual([tableColumns(PARTS).length + 2, true, 'Id'])
    const id = w.find('[data-table-row="p1"] th')
    expect([id.attributes('scope'), id.find('button').attributes('type'), id.text()]).toEqual(['row', 'button', 'p1'])
  })

  it('heads the tick column with the word Select beside the head tick, which keeps its own name', () => {
    const { w } = table(PARTS, parts())
    const head = w.find('thead th')
    expect([head.text(), head.find('[data-table-tick-all]').attributes('aria-label')]).toEqual(['Select', 'Tick every row'])
  })

  it("marks a refused choice invalid, and gives its refusal as an alert", async () => {
    const { w } = table(PARTS, parts(), { answer: { row: 'p2', words: 'Not that stock' } })
    await cell(w, 'p2:stock').setValue('s1')
    expect([issueOf(w, 'p2:stock'), cell(w, 'p2:stock').attributes('aria-invalid'), w.find('[data-cell-issue]').attributes('role')]).toEqual(['Not that stock', 'true', 'alert'])
  })
})

describe('the row open', () => {
  it('brings the row open into sight when the table is drawn', async () => {
    const into = vi.fn()
    Element.prototype.scrollIntoView = into
    table(PARTS, parts(), { openId: 'p2' })
    await nextTick()
    expect(into.mock.contexts.map((el) => (el as HTMLElement).dataset.tableRow)).toEqual(['p2'])
    expect(into.mock.calls[0], 'the least scroll that shows it').toEqual([{ block: 'nearest' }])
  })

  it('emits the id of a row whose id is clicked, marks the row open and brings it into sight', async () => {
    const into = vi.fn()
    Element.prototype.scrollIntoView = into
    const { w } = table(PARTS, parts(), { onOpen: () => {} })
    await w.find('[data-table-open="p2"]').trigger('click')
    expect(w.emitted('open')).toEqual([['p2']])
    await w.setProps({ openId: 'p3' })
    await nextTick()
    expect([w.find('[data-table-row="p3"]').attributes('aria-current'), w.find('[data-table-row="p2"]').attributes('aria-current')]).toEqual(['true', undefined])
    expect(w.find('[data-table-row="p3"]').classes()).toContain('aether-record-table__row--open')
    expect(into.mock.contexts.map((el) => (el as HTMLElement).dataset.tableRow)).toEqual(['p3'])
  })
})

describe('RecordTable: the rules jsdom does not apply', () => {
  const sheet = stylesOf('records/vue/RecordTable.vue')

  it('sets every body cell, and the part inside it, on the middle of its row', () => {
    expect(declared(sheet, '.aether-record-table__table td')['vertical-align']).toBe('middle')
    expect(declared(sheet, '.aether-record-table__table th')['vertical-align']).toBe('middle')
    expect(declared(sheet, '.aether-record-table__table tbody td > *')['vertical-align']).toBe('middle')
    // the anchor is the Tooltip's own element, outside this part's scope (RecordTable.cut.browser.test.ts reads the box)
    expect(declared(sheet, '.aether-record-table__table tbody td > :deep(.aether-tooltip__anchor > *)')['vertical-align'], 'a part in a tooltip').toBe('middle')
    expect(declared(sheet, '.aether-record-table__table tbody th > *')['vertical-align']).toBe('middle')
  })

  it('rings a cut text that is a tab stop as the kit rings a term', () => {
    expect(declared(sheet, '.aether-record-table__text:focus-visible')).toMatchObject({ outline: '2px solid var(--aether-cool)', 'outline-offset': '1px' })
  })

  it('sets the head on its last line, above the rows', () => {
    expect(declared(sheet, '.aether-record-table__table thead th')['vertical-align']).toBe('bottom')
  })

  it("puts a refusal's words beside the refused box, on the row's line", () => {
    const words = declared(sheet, '.aether-record-table__issue')
    expect(words.display).toBe('inline-block')
    expect(words['margin-top']).toBe('0px')
    // its own width, so the column holds the words rather than letting them run under the next one
    expect(words.width).toBe('max-content')
  })

  it('keeps to the width its holder gives it and scrolls its own rows, its first columns fixed', () => {
    const root = declared(sheet, '.aether-record-table')
    // A holder that sets its items at their own width (a column with align-items: flex-start) gave the
    // table its whole width, past the holder, so the holder scrolled and the fixed columns went with it.
    expect(root['max-width']).toBe('100%')
    expect(root.overflow).toBe('auto')
    expect(declared(sheet, '.aether-record-table__tick').left).toBe('0px')
  })

  it('gives the tick column room for its head word, in the one length the rows and Id fixed place read', () => {
    expect(declared(sheet, '.aether-record-table')['--aether-record-table-tick']).toBe('calc(var(--aether-touch-dense) + 12px + 2.5rem)')
    expect(declared(sheet, '.aether-record-table__tick').width).toBe('var(--aether-record-table-tick)')
    expect(declared(sheet, '.aether-record-table__id').left).toBe('var(--aether-record-table-tick)')
  })

  it('draws the fixed edge of the Id column as a line and a shade over the columns that scroll under it', () => {
    for (const at of ['.aether-record-table__id', '.aether-record-table__idhead']) {
      expect(declared(sheet, at)['box-shadow']?.replace(/\s+/g, ' '), at).toBe('1px 0 0 var(--aether-line), 6px 0 10px -6px rgba(0, 0, 0, 0.5)')
    }
  })

  it('fixes Id at the start edge where there is no tick column', () => {
    expect(declared(sheet, '.aether-record-table.aether-record-table--no-ticks')['--aether-record-table-tick']).toBe('0px')
  })

  it('gives a table that shows rows only 12px each side of a cell, and sets its numbers right in figures of one width', () => {
    for (const at of ['th', 'td']) {
      const cellRule = declared(sheet, `.aether-record-table--read .aether-record-table__table ${at}`)
      expect([at, cellRule['padding-left'], cellRule['padding-right']]).toEqual([at, '12px', '12px'])
    }
    expect(declared(sheet, '.aether-record-table__table .aether-record-table__number')['text-align']).toBe('right')
    const figures = declared(sheet, '.aether-record-table__table td.aether-record-table__number')
    expect([figures['font-family'], figures['font-variant-numeric']]).toEqual(['var(--aether-font-mono)', 'tabular-nums'])
  })

  it('sets the head in small muted type 36px high, and each row 38px high', () => {
    const head = declared(sheet, '.aether-record-table__table thead th')
    expect([head.height, head['font-size'], head['font-weight'], head.color]).toEqual(['36px', '0.6875rem', '600', 'var(--aether-ink-soft)'])
    expect(declared(sheet, '.aether-record-table__table tbody td').height).toBe('38px')
  })
})
