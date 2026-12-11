// @vitest-environment node
// Button's small size, mounted live in a browser: the drawn height against the kit's small token, the icon alone a square of
// it, the role and the name, and the keys that press it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

/** A pane's foot of small actions beside a button at the usual size, and a log of what was pressed. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Button from '${partPath('Button.vue')}'
const pressed = ref([])
const press = (n) => () => { pressed.value = [...pressed.value, n] }
const x = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6' }, [h('path', { d: 'M4 4l8 8M12 4l-8 8' })])
createApp({
  render: () => h('div', { style: 'padding: 20px; display: flex; gap: 6px; align-items: flex-start' }, [
    h(Button, { id: 'usual', label: 'Usual', onClick: press('usual') }),
    h(Button, { id: 'open', size: 'small', label: 'Open', onClick: press('open') }),
    h(Button, { id: 'save', size: 'small', tone: 'primary', label: 'Save', onClick: press('save') }),
    h(Button, { id: 'errors', size: 'small', tone: 'danger', count: 3, label: 'errors', onClick: press('errors') }),
    h(Button, { id: 'close', size: 'small', label: 'Close', labelHidden: true, onClick: press('close') }, { icon: x }),
    h('output', { id: 'log' }, pressed.value.join(',')),
  ]),
}).mount('#app')
`
const IDS = ['usual', 'open', 'save', 'errors', 'close']

type Box = { id: string; height: number; width: number }
type Read = { tokens: { usual: number; small: number }; boxes: Box[]; ax: Ax[]; steps: { step: string; focused: string; log: string }[] }

describe("Button's small size, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-button--small'), async (page) => {
      const tokens = (await page.evaluate(`(() => { const s = getComputedStyle(document.documentElement); return { usual: parseFloat(s.getPropertyValue('--aether-button-height')), small: parseFloat(s.getPropertyValue('--aether-button-height-small')) } })()`)) as Read['tokens']
      const boxes = (await page.evaluate(`${JSON.stringify(IDS)}.map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { id, height: r.height, width: r.width } })`)) as Box[]
      const ax = await Promise.all(IDS.map((id) => page.ax(`#${id}`)))
      const steps: Read['steps'] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.id ?? '', log: document.getElementById('log').textContent })`)) as { focused: string; log: string }) })
      await page.evaluate(`document.getElementById('usual').focus()`)
      for (const k of ['Tab', 'Enter', 'Tab', ' ', 'Tab', 'Tab', 'Enter']) {
        await page.key(k)
        await state(k)
      }
      return { tokens, boxes, ax, steps }
    })
  }, 90_000)

  it('draws a small button at the small token, and the usual one at the usual token', () => {
    expect(read.tokens.small).toBeLessThan(read.tokens.usual)
    const by = Object.fromEntries(read.boxes.map((b) => [b.id, b]))
    expect(by.usual!.height).toBeCloseTo(read.tokens.usual, 0)
    for (const id of ['open', 'save', 'errors', 'close']) expect(by[id]!.height, id).toBeCloseTo(read.tokens.small, 0)
  })

  it('draws a small icon alone as a square of the small height', () => {
    const close = read.boxes.find((b) => b.id === 'close')!
    expect(close.width).toBeCloseTo(close.height, 0)
  })

  it('is a button named by its label, its count read first', () => {
    expect(read.ax.map((a) => a?.role?.value)).toEqual(IDS.map(() => 'button'))
    expect(read.ax.map((a) => a?.name?.value)).toEqual(['Usual', 'Open', 'Save', '3 errors', 'Close'])
  })

  it('takes the focus by Tab and is pressed by Enter and Space', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'open', log: '' },
      { step: 'Enter', focused: 'open', log: 'open' },
      { step: 'Tab', focused: 'save', log: 'open' },
      { step: ' ', focused: 'save', log: 'open,save' },
      { step: 'Tab', focused: 'errors', log: 'open,save' },
      { step: 'Tab', focused: 'close', log: 'open,save' },
      { step: 'Enter', focused: 'close', log: 'open,save,close' },
    ])
  })
})
