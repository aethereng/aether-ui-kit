// @vitest-environment node
// A read-only NumberField, mounted live in a browser beside an editable one: typing, the arrow keys, the wheel and a press on
// the kit's arrows step the editable field and leave the read-only one where it was, and the read-only field's arrows are
// drawn disabled. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** The same field twice, read-only and editable, and a read-only one over a set of numbers, whose arrow keys the kit steps. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import NumberField from '${partPath('NumberField.vue')}'
const held = { ro: ref(2), rw: ref(2), set: ref(2) }
const field = (id, more) => h(NumberField, { id, class: id + '-box', 'aria-label': id, step: 1, min: 0, max: 100, modelValue: held[id].value,
  'onUpdate:modelValue': (v) => { held[id].value = v }, ...more })
createApp({
  render: () => h('div', { style: 'width: 300px; padding: 20px; display: grid; gap: 12px' }, [
    field('ro', { readonly: true }),
    field('rw', {}),
    field('set', { readonly: true, values: [1, 2, 3] }),
    h('button', { id: 'away' }, 'away'),
    h('output', { id: 'held' }, [held.ro.value, held.rw.value, held.set.value].join(' ')),
  ]),
}).mount('#app')
`

type Step = { step: string; value: string }
type Read = { steps: Record<string, Step[]>; held: string; arrows: Record<string, { opacity: string; visibility: string; fill: string }>; ax: Record<string, Ax> }

const middle = (sel: string) =>
  `(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`
const arrowLook = (id: string) =>
  `(() => { const a = getComputedStyle(document.querySelector('.${id}-box [data-step="up"]')); return { opacity: a.opacity, visibility: a.visibility, fill: a.backgroundColor } })()`

describe('a read-only NumberField, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-numberfield__arrow'), async (page) => {
      const steps: Read['steps'] = {}
      const arrows: Read['arrows'] = {}
      for (const id of ['ro', 'rw', 'set']) {
        const at = (await page.evaluate(middle(`#${id}`))) as [number, number]
        const log: Step[] = (steps[id] = [])
        const note = async (step: string) => log.push({ step, value: (await page.evaluate(`document.getElementById('${id}').value`)) as string })
        await page.click(at[0], at[1])
        await note('focus')
        await page.type('5')
        await note('type 5')
        await page.key('ArrowUp')
        await note('ArrowUp')
        await page.wheel(at[0], at[1], -120)
        await note('wheel up')
        const arrow = (await page.evaluate(middle(`.${id}-box [data-step="up"]`))) as [number, number]
        await page.hover(arrow[0], arrow[1])
        arrows[id] = (await page.evaluate(arrowLook(id))) as Read['arrows'][string]
        await page.pressOn(`.${id}-box [data-step="up"]`, 'left')
        await note('arrow press')
        await page.clickOn('#away')
      }
      const ax: Record<string, Ax> = {}
      for (const id of ['ro', 'rw']) ax[id] = await page.ax(`#${id}`)
      return { steps, arrows, ax, held: (await page.evaluate(`document.getElementById('held').textContent`)) as string }
    })
  }, 90_000)

  it('steps the editable field on typing, an arrow key, the wheel and a press on its arrow', () => {
    expect(read.steps.rw).toEqual([
      { step: 'focus', value: '2' },
      { step: 'type 5', value: '25' },
      { step: 'ArrowUp', value: '26' },
      { step: 'wheel up', value: '27' },
      { step: 'arrow press', value: '28' },
    ])
  })

  it('leaves the read-only field on its number through all of them, and gives the model nothing', () => {
    expect(read.steps.ro.map((s) => s.value)).toEqual(['2', '2', '2', '2', '2'])
    expect(read.steps.set.map((s) => s.value)).toEqual(['2', '2', '2', '2', '2'])
    expect(read.held.split(' ')).toEqual(['2', expect.any(String), '2'])
  })

  it('draws the read-only field’s arrows disabled, with no fill under the mouse, where the editable one fills', () => {
    expect(read.arrows.rw).toMatchObject({ opacity: '1', visibility: 'visible' })
    expect(read.arrows.ro).toEqual({ opacity: '0.4', visibility: 'visible', fill: 'rgba(0, 0, 0, 0)' })
    expect(read.arrows.rw.fill).not.toBe('rgba(0, 0, 0, 0)')
  })

  it('tells a reader the read-only field cannot be set, and the editable one can: Chrome names the difference `settable`', () => {
    expect([read.ax.ro?.role?.value, axProp(read.ax.ro, 'settable')]).toEqual(['spinbutton', undefined])
    expect([read.ax.rw?.role?.value, axProp(read.ax.rw, 'settable')]).toEqual(['spinbutton', true])
  })
})
