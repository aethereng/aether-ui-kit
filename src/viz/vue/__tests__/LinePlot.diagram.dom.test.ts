import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LinePlot from '../LinePlot.vue'
import { areaPath, evenRange, peakPlace, type LineSeries } from '../../core/plot'
import { resultText } from '../../../controls/core/results'

/* LinePlot's diagram variant: a member diagram with no axes, its zero line across the middle of its box, the area
 * between the line and zero tinted by sign, and with `values` the peak alone, a larger dot with its value in a pill.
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

  it('prints the peak alone with values: a larger dot, and its value in a pill', () => {
    const w = draw({ values: true })
    const dots = w.findAll('circle.aether-line-plot__peak')
    expect(dots.length).toBe(1)
    expect(dots[0]!.attributes('r')).toBe('3')
    expect(w.findAll('[data-pill]').map((p) => p.text())).toEqual([resultText(33.1, 33.1)])
    expect(w.find('text.aether-line-plot__value').exists()).toBe(false)
    expect(draw().find('[data-pill]').exists()).toBe(false)
  })

  it('leaves the line variant as it was: axes, no box, values printed at the ends and the peak in the drawing', () => {
    const w = draw({ variant: undefined, values: true })
    expect(w.find('.aether-line-plot__ticks').exists()).toBe(true)
    expect(w.find('rect.aether-line-plot__box').exists()).toBe(false)
    expect(w.find('[data-pill]').exists()).toBe(false)
    expect(w.findAll('text.aether-line-plot__value').length).toBe(2)
  })
})
