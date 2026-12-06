import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import LinePlot from '../LinePlot.vue'
import { lineStroke, SERIES_COLORS } from '../../core/plot'
import type { LineSeries } from '../../core/plot'

/* The plot's whole contract is what it draws from the data and what it says the reader is on, so
 * these read the drawn path, the ticks' text and the emitted places. jsdom lays nothing out, so the
 * plot keeps its unmeasured width of 320 and a test that points places the svg's box by hand. */

const A: LineSeries = { id: 'a', label: 'First', points: [{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 3 }] }
const B: LineSeries = { id: 'b', label: 'Second', points: [{ x: 0, y: 1 }, { x: Number.NaN, y: 1 }, { x: 2, y: 1 }], style: 'dashed' }
const base = { series: [A], x: { label: 'Time', unit: 's' }, y: { label: 'Height', unit: 'm' } }

/** Lay the svg's box at the page's corner at its own size, so a client place is a pixel of the plot. */
function laidOut(w: ReturnType<typeof mount>) {
  const svg = w.find('svg').element as SVGSVGElement
  const width = Number(svg.getAttribute('width'))
  const height = Number(svg.getAttribute('height'))
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) })
  return svg
}
/** The pixel the plot drew a series' point at, read off its path. */
function pixelOf(w: ReturnType<typeof mount>, series: string, k: number): { x: number; y: number } {
  const d = w.find(`[data-series="${series}"]`).attributes('d')!
  const pts = Array.from(d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g), (m) => ({ x: Number(m[1]), y: Number(m[2]) }))
  return pts[k]!
}
const pointer = (type: string, x: number, y: number, pointerType = 'mouse') =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerType, bubbles: true })

describe('LinePlot: drawing', () => {
  it('draws a line per series through its points, broken where a point is not a number', () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B] } })
    expect(w.find('[data-series="a"]').attributes('d')!.match(/M/g)).toHaveLength(1)
    expect(w.find('[data-series="b"]').attributes('d')!.match(/M/g)).toHaveLength(2)
  })

  it('gives a series without a colour the next of the run, and keeps a colour it is given', () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B, { ...A, id: 'c', color: 'red' }] } })
    expect(w.find('[data-series="a"]').attributes('stroke')).toBe(SERIES_COLORS[0])
    expect(w.find('[data-series="b"]').attributes('stroke')).toBe(SERIES_COLORS[1])
    expect(w.find('[data-series="c"]').attributes('stroke')).toBe('red')
  })

  it('draws each style by the stroke the legend draws it with', () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B, { ...A, id: 'f', style: 'faint' as const }] } })
    for (const [id, style] of [['a', 'solid'], ['b', 'dashed'], ['f', 'faint']] as const) {
      const path = w.find(`[data-series="${id}"]`)
      const want = lineStroke(style)
      expect(path.attributes('stroke-width')).toBe(String(want['stroke-width']))
      expect(path.attributes('stroke-opacity')).toBe(String(want['stroke-opacity']))
      expect(path.attributes('stroke-dasharray')).toBe(want['stroke-dasharray'])
    }
  })

  it('prints the ticks through format, and names each axis with its unit', () => {
    const w = mount(LinePlot, { props: { ...base, format: (v: number) => `<${v}>` } })
    const ticks = w.findAll('.aether-line-plot__ticks text').map((t) => t.text())
    expect(ticks.length).toBeGreaterThan(3)
    expect(ticks.every((t) => /^<-?[\d.]+>$/.test(t))).toBe(true)
    expect(w.find('[data-axis="x"]').text()).toBe('Time (s)')
    expect(w.find('[data-axis="y"]').text()).toBe('Height (m)')
  })

  it('holds 0 on an axis by default, the data alone with zero false, and fixed ends with a range', () => {
    const high = { ...A, points: [{ x: 10, y: 12 }, { x: 20, y: 18 }] }
    const yTicks = (y: object) =>
      mount(LinePlot, { props: { ...base, series: [high], y: { label: 'H', ...y } } })
        .findAll('.aether-line-plot__ticks text[text-anchor="end"]')
        .map((t) => Number(t.text()))
    expect(yTicks({})[0]).toBe(0)
    expect(yTicks({ zero: false })[0]).toBe(12)
    const fixed = yTicks({ range: [0, 100] })
    expect(fixed[0]).toBe(0)
    expect(fixed[fixed.length - 1]).toBe(100)
  })

  it('draws a reference across with its label, and a mark as a dot with its label', () => {
    const w = mount(LinePlot, { props: { ...base, references: [{ y: 2.5, label: 'Limit' }], marks: [{ x: 1, y: 2, label: 'Peak' }] } })
    expect(w.find('[data-reference] line').exists()).toBe(true)
    expect(w.find('[data-reference] text').text()).toBe('Limit')
    expect(w.find('[data-mark] circle').exists()).toBe(true)
    expect(w.find('[data-mark] text').text()).toBe('Peak')
  })

  it('with fixed ends, reads no point past them and draws no reference past them', async () => {
    const over = { ...A, points: [{ x: 0, y: 0.2 }, { x: 1, y: 2 }, { x: 2, y: 0.8 }] }
    const w = mount(LinePlot, {
      props: { ...base, series: [over], y: { label: 'H', range: [0, 1] as const }, references: [{ y: 5, label: 'Far' }, { y: 0.5, label: 'Near' }] },
    })
    const svg = w.find('svg')
    await svg.trigger('keydown', { key: 'ArrowRight' })
    await svg.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('read')!.map((e) => e[0])).toEqual([
      { series: 'a', index: 0 },
      { series: 'a', index: 2 },
    ])
    expect(w.findAll('[data-reference] text').map((t) => t.text())).toEqual(['Near'])
  })

  it('takes its height from height, or from its width over aspect', () => {
    expect(mount(LinePlot, { props: { ...base, height: 240 } }).find('svg').attributes('height')).toBe('240')
    expect(mount(LinePlot, { props: { ...base, aspect: 2 } }).find('svg').attributes('height')).toBe('160')
  })
})

describe('LinePlot: size', () => {
  const real = globalThis.ResizeObserver
  afterEach(() => {
    globalThis.ResizeObserver = real
  })

  it('redraws at its holder\'s width when that changes', async () => {
    // an observer that calls back only for the elements it was asked to observe, as a real one does
    const observed = new Set<Element>()
    let fire: (el: Element) => void = () => {}
    globalThis.ResizeObserver = class {
      constructor(cb: () => void) {
        fire = (el) => {
          if (observed.has(el)) cb()
        }
      }
      observe(el: Element) {
        observed.add(el)
      }
      disconnect() {}
      unobserve() {}
    } as unknown as typeof ResizeObserver
    const w = mount(LinePlot, { props: base })
    expect(w.find('svg').attributes('width')).toBe('320')
    const holder = w.find('[data-line-plot]').element
    Object.defineProperty(holder, 'clientWidth', { value: 640, configurable: true })
    fire(holder)
    await nextTick()
    expect(w.find('svg').attributes('width')).toBe('640')
    expect(w.find('svg').attributes('height')).toBe('400')
  })
})

describe('LinePlot: reading', () => {
  it('reads the point nearest the mouse, by height too, and leaves it when the mouse leaves', async () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B] } })
    const svg = laidOut(w)
    const p = pixelOf(w, 'a', 2)
    svg.dispatchEvent(pointer('pointermove', p.x + 1, p.y + 1))
    await nextTick()
    expect(w.emitted('read')!.at(-1)).toEqual([{ series: 'a', index: 2 }])
    // b's point 2 stands at a's x, below it; b's path holds only its two drawable points
    const q = pixelOf(w, 'b', 1)
    expect(q.x).toBe(p.x)
    svg.dispatchEvent(pointer('pointermove', q.x, q.y + 1))
    expect(w.emitted('read')!.at(-1)).toEqual([{ series: 'b', index: 2 }])
    svg.dispatchEvent(pointer('pointerleave', q.x, q.y))
    expect(w.emitted('read')!.at(-1)).toEqual([null])
  })

  it('picks the point read on a click', async () => {
    const w = mount(LinePlot, { props: base })
    const svg = laidOut(w)
    const p = pixelOf(w, 'a', 1)
    svg.dispatchEvent(pointer('pointermove', p.x, p.y))
    await w.find('svg').trigger('click')
    expect(w.emitted('pick')).toEqual([[{ series: 'a', index: 1 }]])
  })

  it('scrubs under a finger dragged across, and picks nothing on a vertical swipe', async () => {
    const w = mount(LinePlot, { props: base })
    const svg = laidOut(w)
    const p0 = pixelOf(w, 'a', 0)
    const p2 = pixelOf(w, 'a', 2)
    // past the scrub distance across, but further down than across: a scroll
    svg.dispatchEvent(pointer('pointerdown', p0.x, p0.y, 'touch'))
    svg.dispatchEvent(pointer('pointermove', p0.x + 10, p0.y + 40, 'touch'))
    expect(w.emitted('pick')).toBeUndefined()
    svg.dispatchEvent(pointer('pointerup', p0.x, p0.y, 'touch'))
    svg.dispatchEvent(pointer('pointerdown', p0.x, p0.y, 'touch'))
    svg.dispatchEvent(pointer('pointermove', p2.x, p2.y, 'touch'))
    expect(w.emitted('pick')!.at(-1)).toEqual([{ series: 'a', index: 2 }])
    // a finger lifting sends a leave, and the point stays read
    svg.dispatchEvent(pointer('pointerleave', p2.x, p2.y, 'touch'))
    expect(w.emitted('read')!.at(-1)).toEqual([{ series: 'a', index: 2 }])
  })

  it('walks the points with the arrow keys, series by series, past a point that is not a number', async () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B] } })
    const svg = w.find('svg')
    const last = () => w.emitted('read')!.at(-1)![0]
    await svg.trigger('keydown', { key: 'ArrowRight' })
    expect(last()).toEqual({ series: 'a', index: 0 })
    await svg.trigger('keydown', { key: 'End' })
    expect(last()).toEqual({ series: 'b', index: 2 })
    await svg.trigger('keydown', { key: 'ArrowLeft' })
    expect(last()).toEqual({ series: 'b', index: 0 })
    await svg.trigger('keydown', { key: 'ArrowDown' })
    expect(last()).toEqual({ series: 'a', index: 2 })
    await svg.trigger('keydown', { key: 'Home' })
    expect(last()).toEqual({ series: 'a', index: 0 })
    await svg.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('pick')).toEqual([[{ series: 'a', index: 0 }]])
    await svg.trigger('keydown', { key: 'Escape' })
    expect(last()).toBeNull()
  })

  it('starts from the last point on a first left arrow', async () => {
    const w = mount(LinePlot, { props: base })
    await w.find('svg').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.emitted('read')!.at(-1)).toEqual([{ series: 'a', index: 2 }])
  })

  it('shows the tip at the point read, through the tip slot when one is given', async () => {
    const tip = vi.fn((p: { series: LineSeries; index: number; x: string; y: string }) => h('b', `${p.series.label} ${p.index} ${p.x} ${p.y}`))
    const w = mount(LinePlot, { props: base, slots: { tip } })
    expect(w.find('[data-tip]').exists()).toBe(false)
    await w.find('svg').trigger('keydown', { key: 'End' })
    expect(w.find('[data-tip]').text()).toBe('First 2 2 s 3 m')
    const plain = mount(LinePlot, { props: base })
    await plain.find('svg').trigger('keydown', { key: 'End' })
    expect(plain.find('[data-tip]').text()).toContain('First')
    expect(plain.find('[data-tip]').text()).toContain('Height 3 m')
  })
})

describe('LinePlot: the marker the app holds', () => {
  it('stands on the point at names, and is not drawn for null', async () => {
    const w = mount(LinePlot, { props: { ...base, at: { series: 'a', index: 1 } } })
    const p = pixelOf(w, 'a', 1)
    expect(Number(w.find('[data-marker]').attributes('cx'))).toBe(p.x)
    expect(Number(w.find('[data-marker]').attributes('cy'))).toBe(p.y)
    await w.setProps({ at: null })
    expect(w.find('[data-marker]').exists()).toBe(false)
  })
})

describe('LinePlot: for a screen reader', () => {
  it('names the plot and gives every point in a table, with the words for a number that is not one', () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B], noValue: 'none' } })
    expect(w.find('svg').attributes('aria-label')).toBe('Height against Time')
    expect(w.find('caption').text()).toBe('Height against Time')
    const rows = w.findAll('tbody tr').map((r) => r.findAll('th, td').map((c) => c.text()))
    expect(rows).toHaveLength(6)
    expect(rows[4]).toEqual(['Second', 'none', '1'])
    expect(mount(LinePlot, { props: { ...base, ariaLabel: 'Climb' } }).find('caption').text()).toBe('Climb')
  })
})

describe('LinePlot: the playhead a person seeks', () => {
  const sought = (w: ReturnType<typeof mount>) => (w.emitted('update:playhead') ?? []).map((e) => e[0])
  const press = (type: string, x: number, y: number, pointerType = 'mouse') =>
    new PointerEvent(type, { clientX: x, clientY: y, pointerType, button: 0, bubbles: true })
  const drawnAt = (w: ReturnType<typeof mount>) => {
    const c = w.find('[data-playhead] circle')
    return { x: Number(c.attributes('cx')), y: Number(c.attributes('cy')) }
  }

  it('draws none and stays a group without a playhead', () => {
    const w = mount(LinePlot, { props: base })
    expect(w.find('[data-playhead]').exists()).toBe(false)
    expect(w.find('svg').attributes('role')).toBe('group')
    expect(w.find('svg').attributes('aria-valuenow')).toBeUndefined()
  })

  it('is a slider whose value is the place, said in the axes\' words', () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 1 } })
    const svg = w.find('svg')
    expect(svg.attributes('role')).toBe('slider')
    expect([svg.attributes('aria-valuemin'), svg.attributes('aria-valuenow'), svg.attributes('aria-valuemax')]).toEqual(['0', '1', '2'])
    expect(svg.attributes('aria-valuetext')).toBe('Height 2 m, Time 1 s')
    expect(drawnAt(w)).toEqual(pixelOf(w, 'a', 1))
  })

  it('stands between two points for a place between them', () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 0.5 } })
    const a = pixelOf(w, 'a', 0)
    const b = pixelOf(w, 'a', 1)
    const at = drawnAt(w)
    expect(at.x).toBeCloseTo((a.x + b.x) / 2, 0)
    expect(at.y).toBeCloseTo((a.y + b.y) / 2, 0)
  })

  it('steps from point to point on the arrows, Home and End, and reads the point it lands on', async () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 1 } })
    const svg = w.find('svg')
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End']) await svg.trigger('keydown', { key })
    expect(sought(w)).toEqual([2, 0, 2, 0, 0, 2])
    expect(w.emitted('read')!.at(-1)).toEqual([{ series: 'a', index: 2 }])
    await w.setProps({ playhead: 0.5 })
    await svg.trigger('keydown', { key: 'ArrowRight' })
    await svg.trigger('keydown', { key: 'ArrowLeft' })
    expect(sought(w).slice(-2)).toEqual([1, 0])
  })

  it('emits nothing for a key that leaves it where it is, at an end', async () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 2 } })
    await w.find('svg').trigger('keydown', { key: 'ArrowRight' })
    await w.find('svg').trigger('keydown', { key: 'End' })
    expect(sought(w)).toEqual([])
  })

  it('goes to the point nearest a mouse press and follows its drag, and stops when the button comes up', async () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 0 } })
    const svg = laidOut(w)
    const p2 = pixelOf(w, 'a', 2)
    const p1 = pixelOf(w, 'a', 1)
    svg.dispatchEvent(press('pointerdown', p2.x, p2.y))
    svg.dispatchEvent(press('pointermove', p1.x, p1.y))
    svg.dispatchEvent(press('pointerup', p1.x, p1.y))
    svg.dispatchEvent(press('pointermove', p2.x, p2.y))
    expect(sought(w)).toEqual([2, 1])
  })

  it('goes to a finger\'s tap on its click, not as the finger goes down, and not on a vertical swipe', async () => {
    const w = mount(LinePlot, { props: { ...base, playhead: 0 } })
    const svg = laidOut(w)
    const p0 = pixelOf(w, 'a', 0)
    const p2 = pixelOf(w, 'a', 2)
    svg.dispatchEvent(press('pointerdown', p0.x, p0.y, 'touch'))
    svg.dispatchEvent(press('pointermove', p0.x + 10, p0.y + 40, 'touch'))
    svg.dispatchEvent(press('pointerup', p0.x + 10, p0.y + 40, 'touch'))
    expect(sought(w)).toEqual([])
    svg.dispatchEvent(press('pointerdown', p2.x, p2.y, 'touch'))
    expect(sought(w)).toEqual([])
    svg.dispatchEvent(new MouseEvent('click', { clientX: p2.x, clientY: p2.y, bubbles: true }))
    expect(sought(w)).toEqual([2])
  })

  it('runs along the series it is given, over that series\' points that are drawn', async () => {
    const w = mount(LinePlot, { props: { ...base, series: [A, B], playhead: 0, playheadSeries: 'b' } })
    await w.find('svg').trigger('keydown', { key: 'ArrowRight' })
    expect(sought(w)).toEqual([2])
    expect(w.find('[data-playhead] circle').attributes('stroke')).toBe(SERIES_COLORS[1])
    // a press on a's point 1, a little to its left, goes to b's nearest point, b's first
    await w.setProps({ playhead: 2 })
    const svg = laidOut(w)
    const a1 = pixelOf(w, 'a', 1)
    svg.dispatchEvent(press('pointerdown', a1.x - 3, a1.y))
    expect(sought(w).at(-1)).toBe(0)
  })

  it('is not drawn where its series is broken', () => {
    const w = mount(LinePlot, { props: { ...base, series: [B], playhead: 1 } })
    expect(w.find('[data-playhead]').exists()).toBe(false)
    expect(w.find('svg').attributes('aria-valuetext')).toBeUndefined()
  })
})
