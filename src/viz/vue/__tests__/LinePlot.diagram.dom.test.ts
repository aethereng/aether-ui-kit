import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LinePlot from '../LinePlot.vue'
import { areaPath, evenRange, peakPlace, peakTextPlace, type LineSeries } from '../../core/plot'
import { resultText } from '../../../controls/core/results'

/* LinePlot's diagram variant: a member diagram with no axes, its zero line across the middle of its box, the area
 * between the line and zero tinted by sign, and with `values` the peak alone, a larger dot with its value beside it.
 * The line variant is held by LinePlot.dom.test.ts and LinePlot.values.dom.test.ts; the last case here is its arm. */

/** A moment along a member: below zero at the start, its peak at the end. */
const moment: LineSeries = { id: 'm', label: 'M', points: [-21, -6, 9, 20, 33.1].map((y, x) => ({ x, y })) }
const draw = (props: Record<string, unknown> = {}) =>
  mount(LinePlot, { props: { series: [moment], x: { label: 'Station', unit: 'm' }, y: { label: 'M', unit: 'kN·m' }, variant: 'diagram', ...props } })

describe('the parts a diagram is drawn from', () => {
  it('runs its values even about zero', () => {
    expect(evenRange([-21, 33.1, Number.NaN])).toEqual([-33.1, 33.1])
    expect(evenRange([0, Number.NaN])).toEqual([-1, 1])
  })

  it('closes each unbroken run of the line on the zero line', () => {
    const at = (p: { x: number; y: number }) => p
    expect(areaPath([{ x: 0, y: 1 }, { x: 1, y: 2 }, { x: 2, y: Number.NaN }, { x: 3, y: 4 }], at, 0)).toBe('M0 0L0 1L1 2L1 0ZM3 0L3 4L3 0Z')
  })

  it('prints a peak value on the side of the dot with the more room, and inside the box', () => {
    // a box 300 wide from 20 to 72: a dot high on the right, one low on the left, and one at the box's very top
    expect(peakTextPlace({ x: 296, y: 26 }, 300, 20, 72)).toEqual({ x: 288, y: 40, anchor: 'end' })
    expect(peakTextPlace({ x: 4, y: 66 }, 300, 20, 72)).toEqual({ x: 12, y: 60, anchor: 'start' })
    expect(peakTextPlace({ x: 150, y: 70 }, 300, 20, 72).y).toBe(64)
    expect(peakTextPlace({ x: 150, y: 21 }, 300, 20, 72)).toEqual({ x: 158, y: 35, anchor: 'start' })
    expect(peakTextPlace({ x: 150, y: 46 }, 300, 20, 30).y).toBe(26)
  })

  it('takes the peak by size, the first of equal ones', () => {
    expect(peakPlace([{ x: 0, y: 2 }, { x: 1, y: -5 }, { x: 2, y: 5 }])).toBe(1)
    expect(peakPlace([{ x: 0, y: Number.NaN }])).toBe(-1)
  })
})

describe('a LinePlot drawn as a diagram', () => {
  it('draws no axes: the label and unit above a box, and no ticks or grid', () => {
    const w = draw()
    expect(w.find('.aether-line-plot__ticks').exists()).toBe(false)
    expect(w.find('.aether-line-plot__grid').exists()).toBe(false)
    expect(w.find('.aether-line-plot__head').text()).toBe('M')
    expect(w.find('.aether-line-plot__head-unit').text()).toBe('kN·m')
    expect(w.find('rect.aether-line-plot__box').exists()).toBe(true)
  })

  it('draws the zero line across the middle of its box, and the line from end to end of it', () => {
    const w = draw()
    const box = w.find('rect.aether-line-plot__box')
    const middle = Number(box.attributes('y')) + Number(box.attributes('height')) / 2
    const zero = w.find('line.aether-line-plot__zero-line')
    expect(Number(zero.attributes('y1'))).toBeCloseTo(middle, 5)
    const width = Number(box.attributes('width')) + 1
    const d = w.find('path.aether-line-plot__line--diagram').attributes('d')!
    expect(d.startsWith(`M${zero.attributes('x1')} `)).toBe(true)
    expect(Number(zero.attributes('x2'))).toBe(width - Number(zero.attributes('x1')))
    expect(d).toContain(`L${zero.attributes('x2')} `)
  })

  it('tints the area above zero and the area below it apart', () => {
    const paths = draw().findAll('[data-area] path')
    expect(paths.map((p) => p.classes().find((c) => c.startsWith('aether-line-plot__area--')))).toEqual([
      'aether-line-plot__area--positive',
      'aether-line-plot__area--negative',
    ])
    expect(paths[0]!.attributes('clip-path')).not.toBe(paths[1]!.attributes('clip-path'))
  })

  it('prints the peak alone with values: a larger dot, and its value beside it as text, with no pill', () => {
    const w = draw({ values: true })
    const dots = w.findAll('circle.aether-line-plot__peak')
    expect(dots.length).toBe(1)
    expect(dots[0]!.attributes('r')).toBe('3')
    const values = w.findAll('text.aether-line-plot__peak-value')
    expect(values.map((t) => t.text())).toEqual([resultText(33.1, 33.1)])
    // the peak stands at the top of the box's end, so its value is anchored at its end, 8 px in and 14 px down
    const dot = { x: Number(dots[0]!.attributes('cx')), y: Number(dots[0]!.attributes('cy')) }
    expect(values[0]!.attributes('text-anchor')).toBe('end')
    expect(Number(values[0]!.attributes('x'))).toBe(dot.x - 8)
    expect(Number(values[0]!.attributes('y'))).toBe(dot.y + 14)
    expect(w.find('.aether-line-plot__pill').exists()).toBe(false)
    expect(w.find('[data-pill]').exists()).toBe(false)
    expect(w.find('text.aether-line-plot__value').exists()).toBe(false)
    expect(draw().find('text.aether-line-plot__peak-value').exists()).toBe(false)
  })

  it('prints both end values under its box with values, the start on the left and the end on the right', () => {
    const shear: LineSeries = { id: 'v', label: 'V', points: [12.4, 30, -8, -11.6].map((y, x) => ({ x, y })) }
    const w = draw({ values: true, series: [shear] })
    const row = w.findAll('[data-ends]')
    expect(row).toHaveLength(1)
    expect(row[0]!.findAll('span').map((s) => s.text())).toEqual([resultText(12.4, 30), resultText(-11.6, 30)])
    expect(row[0]!.attributes('aria-hidden')).toBe('true')
    // the peak inside the end values is printed in the box alone
    expect(w.findAll('text.aether-line-plot__peak-value').map((t) => t.text())).toEqual([resultText(30, 30)])
  })

  it('prints an end that is the peak in both places: by its dot in the box, and in the row', () => {
    const w = draw({ values: true })
    expect(w.findAll('text.aether-line-plot__peak-value').map((t) => t.text())).toEqual([resultText(33.1, 33.1)])
    expect(w.find('[data-ends]').findAll('span').map((s) => s.text())).toEqual([resultText(-21, 33.1), resultText(33.1, 33.1)])
  })

  it('prints no end values without values, nor under the line variant', () => {
    expect(draw().find('[data-ends]').exists()).toBe(false)
    expect(draw({ variant: undefined, values: true }).find('[data-ends]').exists()).toBe(false)
  })

  it('leaves the line variant as it was: axes, no box, values printed at the ends and the peak in the drawing', () => {
    const w = draw({ variant: undefined, values: true })
    expect(w.find('.aether-line-plot__ticks').exists()).toBe(true)
    expect(w.find('rect.aether-line-plot__box').exists()).toBe(false)
    expect(w.find('[data-pill]').exists()).toBe(false)
    expect(w.findAll('text.aether-line-plot__value').length).toBe(2)
  })
})
