import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LinePlot from '../LinePlot.vue'
import { printedPlaces, type LineSeries, type PlotPoint } from '../../core/plot'
import { resultText } from '../../../controls/core/results'

/* With `values` a LinePlot prints each line's value at both ends and at its peak, the point of the
 * largest size, in the kit's result figures. The read-out on hover is held by LinePlot.dom.test.ts. */

const line = (ys: number[]): PlotPoint[] => ys.map((y, x) => ({ x, y }))

describe('the places a line prints', () => {
  it('are its two ends and its peak, in the line order', () => {
    expect(printedPlaces(line([1, 5, 3, 2]))).toEqual([0, 1, 3])
  })

  it('take the peak by size, so a low peak counts', () => {
    expect(printedPlaces(line([1, -7, 3, 2]))).toEqual([0, 1, 3])
  })

  it('print a peak that is an end once', () => {
    expect(printedPlaces(line([9, 5, 3]))).toEqual([0, 2])
    expect(printedPlaces(line([4]))).toEqual([0])
  })

  it('skip the points that are not numbers, at an end too', () => {
    expect(printedPlaces(line([Number.NaN, 2, 6, 1, Number.NaN]))).toEqual([1, 2, 3])
  })

  it('are none for a line with no number', () => {
    expect(printedPlaces(line([Number.NaN]))).toEqual([])
    expect(printedPlaces([])).toEqual([])
  })
})

const YS = [-20.04, 4.13, 18.62, 24.31, 21.47, 10.25, 3e-12]
const series: LineSeries[] = [{ id: 'm', label: 'Moment', points: line(YS) }]
const plot = (values?: boolean) =>
  mount(LinePlot, {
    props: {
      series,
      x: { label: 'Station', unit: 'm' },
      y: { label: 'Moment', unit: 'kN·m' },
      height: 200,
      ...(values === undefined ? {} : { values }),
    },
    attachTo: document.body,
  })

describe('a LinePlot with values', () => {
  it('prints the ends and the peak in the result figures, the noise end as 0', () => {
    const w = plot(true)
    const printed = w.findAll('[data-value] text').map((t) => t.text())
    expect(printed).toEqual([resultText(-20.04), resultText(24.31), '0'])
    expect(printed).toEqual(['-20', '24.3', '0'])
    expect(w.findAll('[data-value] circle')).toHaveLength(3)
    w.unmount()
  })

  it('stands each text inside the plot: the first anchored at its start, the last at its end', () => {
    const w = plot(true)
    const anchors = w.findAll('[data-value] text').map((t) => t.attributes('text-anchor'))
    expect(anchors[0]).toBe('start')
    expect(anchors[2]).toBe('end')
    w.unmount()
  })

  it('prints nothing without the option', () => {
    const w = plot()
    expect(w.findAll('[data-value]')).toHaveLength(0)
    w.unmount()
  })
})
