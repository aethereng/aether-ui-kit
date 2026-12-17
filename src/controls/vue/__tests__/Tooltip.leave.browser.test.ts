// @vitest-environment node
// A pointer leaving a Tooltip's trigger, mounted live in a browser: it hides a tip the pointer opened, and keeps one that
// keyboard focus holds while that focus stays, whether the pointer moves off the trigger or the trigger moves out from
// under a resting pointer as the page lays out again. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 80px 200px' }, [
    h('button', { type: 'button', class: 'before' }, 'Before'),
    h(Tooltip, { text: 'Export the model', placement: 'bottom' }, () => h('button', { type: 'button', class: 'save' }, 'Save')),
  ]),
}).mount('#app')
window.leaves = 0
document.querySelector('.save').addEventListener('pointerleave', () => window.leaves++)
`
type Step = { tip: boolean; focused: string; leaves: number }

const STEP = `({ tip: document.querySelector('[role="tooltip"]').matches(':popover-open'), focused: document.activeElement.className || '', leaves: window.leaves })`
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('a pointer leaving a Tooltip trigger, mounted in a browser', () => {
  const steps: Record<string, Step> = {}
  beforeAll(async () => {
    await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const step = async (name: string) => (steps[name] = (await page.evaluate(STEP)) as Step)
      const at = (await page.evaluate(`(() => { const r = document.querySelector('.save').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)) as [number, number]
      // the pointer alone: it rests past the dwell, then moves off
      await page.hover(at[0], at[1])
      await wait(600)
      await step('hover')
      await page.hover(at[0], at[1] + 200)
      await wait(50)
      await step('hover, then off')
      // the keyboard: Tab onto the trigger, then the pointer crosses it and moves off
      await page.evaluate(`document.querySelector('.before').focus()`)
      await page.key('Tab')
      await step('Tab')
      await page.hover(at[0], at[1])
      await page.hover(at[0], at[1] + 200)
      await wait(50)
      await step('Tab, pointer across and off')
      // the pointer resting on the focused trigger as a line above it pushes the trigger down, from under the pointer
      await page.hover(at[0], at[1])
      await wait(50)
      await step('Tab, pointer resting on the trigger')
      await page.evaluate(`(() => { const p = document.createElement('p'); p.textContent = 'A line above'; p.style.margin = '0 0 40px'; document.body.prepend(p) })()`)
      // Chrome reports the leave on the pointer's next move or hover update; a move of one pixel brings it
      await page.hover(at[0] + 1, at[1])
      await wait(50)
      await step('Tab, trigger moved from under the pointer')
      await page.key('Escape')
      await step('Escape')
      await page.key('Tab')
      await step('Tab away')
    })
  }, 90_000)

  it('hides a tip the pointer opened when the pointer moves off', () => {
    expect([steps['hover']!.tip, steps['hover, then off']!.tip]).toEqual([true, false])
    expect(steps['hover, then off']!.leaves).toBe(1)
  })

  it('keeps a tip keyboard focus holds when the pointer crosses the trigger and moves off', () => {
    expect([steps['Tab']!.tip, steps['Tab']!.focused]).toEqual([true, 'save'])
    const s = steps['Tab, pointer across and off']!
    expect([s.tip, s.focused, s.leaves]).toEqual([true, 'save', 2])
  })

  it('keeps it when the trigger moves out from under a resting pointer', () => {
    const r = steps['Tab, pointer resting on the trigger']!
    expect([r.tip, r.focused, r.leaves]).toEqual([true, 'save', 2])
    const s = steps['Tab, trigger moved from under the pointer']!
    expect([s.tip, s.focused, s.leaves]).toEqual([true, 'save', 3])
  })

  it('hides it on Escape with focus staying, and when focus moves on', () => {
    expect([steps['Escape']!.tip, steps['Escape']!.focused]).toEqual([false, 'save'])
    expect(steps['Tab away']!.tip).toBe(false)
  })
})
