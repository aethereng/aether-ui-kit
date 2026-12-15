import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import GalleryExample from '../gallery/examples/GalleryExample.vue'
import LegendExample from '../gallery/examples/LegendExample.vue'
import ProgressOverlayExample from '../gallery/examples/ProgressOverlayExample.vue'
import IconExample from '../gallery/examples/IconExample.vue'
import RecordFieldExample from '../gallery/examples/RecordFieldExample.vue'
import RecordTableExample from '../gallery/examples/RecordTableExample.vue'
import NetworkGraphExample from '../gallery/examples/NetworkGraphExample.vue'
import Spinner from '../controls/vue/Spinner.vue'

/* The site's newest examples, mounted through the imports a reader copies. Each is also the source its
 * own Template and Script tabs show. */

describe('the legend on the site', () => {
  it('draws two ramps and the two states with no ramp, in the words the example gives it', () => {
    const w = mount(LegendExample)
    expect(w.findAll('[data-legend="ramp"]')).toHaveLength(2)
    expect(w.find('[data-legend="zero"]').text()).toBe('No snow fell on this map.')
    expect(w.find('[data-legend="nonfinite"]').text()).toContain('has no range')
    expect(w.find('[data-legend="nonfinite-key"]').text()).toBe('No reading at 3 stations')
  })
})

describe('the overlay on the site', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const press = (w: ReturnType<typeof mount>, index: number) => w.findAll('button')[index]!.trigger('click')
  const advance = async (ms: number) => {
    vi.advanceTimersByTime(ms)
    await nextTick()
  }
  /* The example also draws an overlay that stays open over a pane (`.g-pane`), with its own bar and time left.
   * Every read here is of the page overlay, the one the run buttons drive. */
  const pageOverlay = (w: ReturnType<typeof mount>) => {
    const pages = w.findAll('.aether-progress-overlay').filter((o) => !o.element.closest('.g-pane'))
    expect(pages, 'one overlay outside the pane').toHaveLength(1)
    return pages[0]!
  }

  it('shows for work past the delay, sweeps with no measure, and goes when stopped', async () => {
    const w = mount(ProgressOverlayExample)
    await press(w, 0)
    await advance(200)
    const overlay = pageOverlay(w)
    expect(overlay.classes()).toContain('is-visible')
    expect(overlay.find('.aether-progress-overlay__comet').exists()).toBe(true)
    await overlay.find('.aether-progress-overlay__stop button').trigger('click')
    expect(w.find('.g-ex-state').text()).toContain('open = false')
    await advance(500)
    expect(overlay.classes()).not.toContain('is-visible')
    w.unmount()
  })

  it('fills the bar for work that reports a fraction, and ends by itself', async () => {
    const w = mount(ProgressOverlayExample)
    await press(w, 1)
    await advance(1500)
    const value = Number(pageOverlay(w).find('[role="progressbar"]').attributes('aria-valuenow'))
    expect(value).toBeGreaterThan(40)
    expect(value).toBeLessThan(60)
    await advance(2000)
    expect(w.find('.g-ex-state').text()).toContain('open = false')
    w.unmount()
  })

  it('never shows for work inside the delay', async () => {
    const w = mount(ProgressOverlayExample)
    await press(w, 2)
    expect(w.find('.g-ex-state').text(), 'precondition: the work started').toContain('open = true')
    await advance(150)
    expect(w.find('.g-ex-state').text(), 'precondition: the work ended').toContain('open = false')
    await advance(1000)
    expect(pageOverlay(w).classes()).not.toContain('is-visible')
    w.unmount()
  })

  it('sets the time left beside the bar for work that knows it, and says it in the bar’s value', async () => {
    const w = mount(ProgressOverlayExample)
    await press(w, 3)
    await advance(2000)
    expect(pageOverlay(w).get('.aether-progress-overlay__left').text()).toBe('about 4 s left')
    expect(pageOverlay(w).get('[role="progressbar"]').attributes('aria-valuetext')).toBe('33%, about 4 s left')
    // the other arm: work with no time left draws none
    await pageOverlay(w).get('.aether-progress-overlay__stop button').trigger('click')
    await press(w, 1)
    await advance(200)
    expect(w.find('.g-ex-state').text(), 'precondition: the work with no time left runs').toContain('open = true')
    expect(pageOverlay(w).classes(), 'precondition: its card shows').toContain('is-visible')
    expect(pageOverlay(w).find('.aether-progress-overlay__left').exists()).toBe(false)
    w.unmount()
  })

  it('holds the spinner from this kit in the mark', () => {
    expect(pageOverlay(mount(ProgressOverlayExample)).find('.aether-progress-overlay__mark').findComponent(Spinner).exists()).toBe(true)
  })

  it('leaves no timer when it goes mid-run', async () => {
    const w = mount(ProgressOverlayExample)
    await press(w, 0)
    w.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('the gallery on the site', () => {
  it('reports the card that was pressed', async () => {
    const w = mount(GalleryExample)
    expect(w.find('.g-ex-state').text()).toContain('nothing yet')
    await w.find('[data-card="valley"] button').trigger('click')
    expect(w.find('.g-ex-state').text()).toContain('valley')
  })

  it('reports a chip apart from its card', async () => {
    const w = mount(GalleryExample)
    await w.findAll('[data-card="valley"] [data-card-chips] button')[1]!.trigger('click')
    expect(w.find('.g-ex-state').text()).toContain('chip = valley / runoff')
    expect(w.find('.g-ex-state').text()).toContain('nothing yet')
  })

  it('draws every family, the starters as six compact tiles, a foot and a note', () => {
    const w = mount(GalleryExample)
    expect(w.findAll('section').map((s) => s.attributes('data-family'))).toEqual(['maps', 'charts', 'start'])
    expect(w.findAll('[data-family="start"] .aether-gallery__card--compact')).toHaveLength(6)
    expect(w.find('[data-card="blank"] .aether-gallery__drawing svg path').exists()).toBe(true)
    expect(w.find('[data-card="file"] .aether-gallery__drawing svg path').exists()).toBe(true)
    expect(w.find('[data-card="coast"] img').attributes('src')).toMatch(/^data:image[/]svg/)
    expect(w.find('[data-card="valley"] [data-card-foot] svg').exists()).toBe(true)
    expect(w.find('[data-card="seasons"] [data-card-note]').text()).toContain('Credit.')
  })
})

describe('the icon on the site', () => {
  it('draws five, and names only the one with nothing beside it', () => {
    const w = mount(IconExample)
    const svgs = w.findAll('svg')
    expect(svgs).toHaveLength(5)
    const named = svgs.filter((s) => s.attributes('aria-hidden') !== 'true')
    expect(named.map((s) => s.attributes('aria-label'))).toEqual(['Needs review'])
  })
})

describe('the record field on the site', () => {
  it('takes a depth typed in mm and keeps it in m', async () => {
    const w = mount(RecordFieldExample, { attachTo: document.body })
    const depth = w.find('input[data-field="depth"]')
    expect((depth.element as HTMLInputElement).value).toBe('300')
    await depth.setValue('450')
    await depth.trigger('change')
    expect(w.find('.g-ex-state').text()).toContain('"depth":0.45')
    w.unmount()
  })

  it('answers a depth it cannot read beside the field, and gives nothing', async () => {
    const w = mount(RecordFieldExample, { attachTo: document.body })
    const depth = w.find('input[data-field="depth"]')
    await depth.setValue('deep')
    await depth.trigger('change')
    expect(w.find('[data-field-row="depth"]').text()).toContain('Write a number')
    expect(w.find('.g-ex-state').text()).toContain('"depth":0.3')
    w.unmount()
  })
})

describe('the record table on the site', () => {
  it('draws a row per member, refuses a depth of 0 where the app does, and shows the results with no field', async () => {
    const w = mount(RecordTableExample, { attachTo: document.body })
    const [edit, results] = w.findAll('.aether-record-table')
    expect([edit, results].map((t) => t?.findAll('[data-table-open]').map((b) => b.text()))).toEqual([
      ['B1', 'B2', 'B3', 'C1'],
      ['B1', 'B2', 'B3', 'C1'],
    ])
    expect(results!.findAll('input, select').length, 'the results: text, no field').toBe(0)
    expect(edit!.findAll('input, select').length, 'the edited table: fields').toBeGreaterThan(0)
    const cell = edit!.find('[data-cell="B2:depth"]')
    ;(cell.element as HTMLInputElement).value = '0'
    await cell.trigger('change')
    expect(cell.element.closest('td')!.querySelector('[data-cell-issue]')?.textContent).toContain('A depth is more than 0')
    w.unmount()
  })

  it("draws the z axis as a column per axis, and the app's refusal of one names its axis", async () => {
    const w = mount(RecordTableExample, { attachTo: document.body })
    const edit = w.find('.aether-record-table')
    expect(['z.x', 'z.y', 'z.z'].map((k) => edit.find(`th[data-column="${k}"]`).text())).toEqual(['z axis x', 'z axis y', 'z axis z'])
    const cell = edit.find('[data-cell="B1:z.z"]')
    ;(cell.element as HTMLInputElement).value = '0'
    await cell.trigger('change')
    expect(cell.element.closest('td')!.querySelector('[data-cell-issue]')?.textContent?.trim()).toBe('z axis z: the axis needs a length')
    w.unmount()
  })
})

describe('the network graph on the site', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('settles its nodes around the middle of the stage it draws them on one to one', async () => {
    // The example seeds its nodes with Math.random: a fixed sequence makes the run the same each time.
    let seed = 7
    vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    const w = mount(NetworkGraphExample)
    for (let i = 0; i < 3000 && !w.text().includes('layout = settled'); i++) {
      vi.advanceTimersToNextFrame()
      if (i % 50 === 0) await nextTick()
    }
    await nextTick()
    expect(w.text(), 'precondition: the layout settled').toContain('layout = settled')
    const at = w.findAll('.aether-network-graph__node').map((g) => g.attributes('transform')!.match(/translate\(([-\d.e]+),([-\d.e]+)\)/)!.slice(1).map(Number))
    expect(at).toHaveLength(18)
    const mean = (k: number) => at.reduce((s, p) => s + p[k]!, 0) / at.length
    // The stage is 560 by 360. Pulled toward the origin, its top left corner, the nodes settled about (131, 118).
    expect(Math.abs(mean(0) - 280)).toBeLessThan(40)
    expect(Math.abs(mean(1) - 180)).toBeLessThan(40)
    w.unmount()
  })
})
