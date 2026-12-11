// @vitest-environment node
// A Slider named by a caller's aria-label, mounted live in a browser: the name and the description reach the range the
// keyboard focuses, and a box beside it takes the same name. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** Two sliders as a lesson draws them: a symbol for a label on the page and words for the name a reader hears. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Slider from '${partPath('Slider.vue')}'
const xi = ref(0.4), load = ref(10)
createApp({
  render: () => h('div', { style: 'width: 420px; padding: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h('span', { 'aria-hidden': 'true' }, 'ξ'),
    h(Slider, { id: 'xi', class: 'lesson-slider', 'data-name': 'xi', 'aria-label': 'the parameter xi', 'aria-describedby': 'xi-hint',
      min: 0, max: 1, step: 0.1, modelValue: xi.value, 'onUpdate:modelValue': (v) => { xi.value = v } }),
    h('p', { id: 'xi-hint' }, 'Where the point sits along the element'),
    h('span', { id: 'xi-value' }, String(xi.value)),
    h(Slider, { 'aria-label': 'the load', box: true, min: 0, max: 50, step: 5, modelValue: load.value, 'onUpdate:modelValue': (v) => { load.value = v } }),
  ]),
}).mount('#app')
`

type Read = { range: Ax; box: Ax; wrapper: { label: string | null; className: string; dataName: string | null; rangeId: string }; steps: { step: string; focused: string; xi: string }[] }

describe("a Slider's attributes, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-slider'), async (page) => {
      const range = await page.ax('.lesson-slider input[type="range"]')
      const box = await page.ax('.aether-slider__box input')
      const wrapper = (await page.evaluate(`(() => { const w = document.querySelector('.lesson-slider'); return { label: w.getAttribute('aria-label'), className: w.className, dataName: w.getAttribute('data-name'), rangeId: w.querySelector('input').id } })()`)) as Read['wrapper']
      const steps: Read['steps'] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.id ?? '', xi: document.getElementById('xi-value').textContent })`)) as { focused: string; xi: string }) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'ArrowRight', 'ArrowRight', 'Home']) {
        await page.key(k)
        await state(k)
      }
      return { range, box, wrapper, steps }
    })
  }, 90_000)

  it('names and describes the range by the caller’s attributes', () => {
    expect(read.range?.role?.value).toBe('slider')
    expect(read.range?.name?.value).toBe('the parameter xi')
    expect((read.range as { description?: { value: string } })?.description?.value).toBe('Where the point sits along the element')
    expect(axProp(read.range, 'valuemax')).toBe(1)
  })

  it('keeps the class and data attributes on the wrapper, and the name and the id on the range', () => {
    expect(read.wrapper.label).toBeNull()
    expect(read.wrapper.className).toContain('lesson-slider')
    expect(read.wrapper.dataName).toBe('xi')
    expect(read.wrapper.rangeId).toBe('xi')
  })

  it('names the box beside a range by the same words when no label points at the range', () => {
    expect(read.box?.role?.value).toBe('spinbutton')
    expect(read.box?.name?.value).toBe('the load')
  })

  it('takes the focus by Tab under its name, and the arrows and Home move the value', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'the parameter xi', xi: '0.4' },
      { step: 'ArrowRight', focused: 'the parameter xi', xi: '0.5' },
      { step: 'ArrowRight', focused: 'the parameter xi', xi: '0.6' },
      { step: 'Home', focused: 'the parameter xi', xi: '0' },
    ])
  })
})
