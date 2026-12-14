// @vitest-environment node
// Select's `repick`, mounted in a browser: the shown row picked again from the open list emits it, by the mouse and by the
// keys, and a pick of another row emits `update:modelValue` alone. The list is the kit's own only where Chrome draws it with
// `appearance: base-select`, and only there are its rows elements that take a press, so this runs in Chrome. See
// browserPage.ts.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** A Select of three rows showing Beta, whose emits are written to a log; a parent that takes every pick. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Select from '${partPath('Select.vue')}'
const shown = ref('b')
window.__log = []
const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }]
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 300px' }, [
    h(Select, { id: 's', modelValue: shown.value, options,
      'onUpdate:modelValue': (v) => { window.__log.push('update ' + v); shown.value = v },
      onRepick: (v) => window.__log.push('repick ' + v) }),
  ]),
}).mount('#app')
`

/** What each gesture emitted, the value shown after it, and whether the list was open. */
type Step = { log: string[]; value: string; open: boolean }

describe('Select repick, mounted in a browser', () => {
  let steps: Record<string, Step>
  let supported: boolean
  beforeAll(async () => {
    steps = await withPage(await bundle(ENTRY, 'aether-select'), async (page) => {
      supported = (await page.evaluate(`CSS.supports('appearance', 'base-select')`)) as boolean
      const out: Record<string, Step> = {}
      const step = async (name: string, act: () => Promise<void>) => {
        await page.evaluate(`window.__log = []`)
        await act()
        await page.evaluate(`new Promise((r) => setTimeout(r, 50))`)
        out[name] = (await page.evaluate(`({ log: window.__log.slice(), value: document.getElementById('s').value, open: document.getElementById('s').matches(':open') })`)) as Step
      }
      const row = (v: string) => `#s option[value="${v}"]`
      // the mouse: open, then the shown row; open, then another row
      await step('mouse: open the list', () => page.clickOn('#s'))
      await step('mouse: the shown row', () => page.clickOn(row('b')))
      await step('mouse: open the list again', () => page.clickOn('#s'))
      await step('mouse: another row', () => page.clickOn(row('c')))
      // the keys, from the field with the focus: Enter opens and Enter picks the shown row; Space and Space; Enter, then
      // ArrowUp and Enter pick the row above; Escape closes with no pick; the closed field's ArrowDown opens
      await page.evaluate(`document.getElementById('s').focus()`)
      await step('Enter: open the list', () => page.key('Enter'))
      await step('Enter: the shown row', () => page.key('Enter'))
      await step('Space: open the list', () => page.key(' '))
      await step('Space: the shown row', () => page.key(' '))
      await step('Enter: open the list, ArrowUp', async () => {
        await page.key('Enter')
        await page.key('ArrowUp')
      })
      await step('Enter: the row above', () => page.key('Enter'))
      await step('ArrowDown: open the list', () => page.key('ArrowDown'))
      await step('Escape: close it', () => page.key('Escape'))
      // the mouse pressed on the field and released on the shown row, read where the open list draws it
      const centre = (sel: string) => page.evaluate(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`) as Promise<[number, number]>
      await page.clickOn('#s')
      const [field, shownRow] = [await centre('#s'), await centre(row('b'))]
      await page.key('Escape')
      await step('drag: from the field to the shown row', () => page.drag(field, shownRow, 6))
      // a page that takes Space for its own, such as play and pause: the browser makes no pick, and the list stays open
      await page.evaluate(`document.getElementById('s').focus()`)
      await page.key('Enter')
      await page.evaluate(`window.__take = (e) => { if (e.key === ' ') e.preventDefault() }; window.addEventListener('keydown', window.__take); true`)
      await step('Space taken by the page, on the shown row', () => page.key(' '))
      await page.evaluate(`window.removeEventListener('keydown', window.__take); true`)
      await page.key('Escape')
      return out
    })
  }, 90_000)

  it('runs in a Chrome that draws the list itself', () => {
    expect(supported, 'appearance: base-select').toBe(true)
  })

  it('emits repick alone when the shown row is clicked, and update:modelValue alone for another row', () => {
    expect(steps['mouse: open the list']).toEqual({ log: [], value: 'b', open: true })
    expect(steps['mouse: the shown row']).toEqual({ log: ['repick b'], value: 'b', open: false })
    expect(steps['mouse: open the list again']).toEqual({ log: [], value: 'b', open: true })
    expect(steps['mouse: another row']).toEqual({ log: ['update c'], value: 'c', open: false })
  })

  it('emits repick alone for the shown row picked with Enter or with Space, and update:modelValue alone for another row', () => {
    expect(steps['Enter: open the list']).toEqual({ log: [], value: 'c', open: true })
    expect(steps['Enter: the shown row']).toEqual({ log: ['repick c'], value: 'c', open: false })
    expect(steps['Space: open the list']).toEqual({ log: [], value: 'c', open: true })
    expect(steps['Space: the shown row']).toEqual({ log: ['repick c'], value: 'c', open: false })
    expect(steps['Enter: open the list, ArrowUp']).toEqual({ log: [], value: 'c', open: true })
    expect(steps['Enter: the row above']).toEqual({ log: ['update b'], value: 'b', open: false })
  })

  it('emits repick for the shown row picked by a press on the field released on the row', () => {
    expect(steps['drag: from the field to the shown row']).toEqual({ log: ['repick b'], value: 'b', open: false })
  })

  it('emits nothing for a list opened and closed with no pick', () => {
    expect(steps['ArrowDown: open the list']).toEqual({ log: [], value: 'b', open: true })
    expect(steps['Escape: close it']).toEqual({ log: [], value: 'b', open: false })
  })

  it('emits nothing for a Space the page takes for its own, the list still open with nothing picked', () => {
    expect(steps['Space taken by the page, on the shown row']).toEqual({ log: [], value: 'b', open: true })
  })
})
