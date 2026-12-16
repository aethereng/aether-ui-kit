// @vitest-environment node
// A Tooltip around a button that opens a popup of the caller's own, mounted live in a browser. The popup hands focus
// back to the button as it closes: before its `aria-expanded` clears, in Vue's next tick after it, and in a promise
// chain a few microtasks later. The tip stays down on each of those, and a keyboard focus the button takes after them
// shows it. Each case also reads that the focus handed back is keyboard focus, which is the focus that shows a tip, so a
// tip that stays down says the hand-back was recognised. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, nextTick, ref } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
const open = ref(false)
const trigger = () => document.querySelector('.trigger')
window.openIt = async () => { open.value = true; await nextTick(); document.querySelector('.inside').focus() }
window.closeBefore = async () => { trigger().focus(); open.value = false }
window.closeTick = async () => { open.value = false; await nextTick(); trigger().focus() }
window.closeChain = async () => {
  open.value = false
  await nextTick()
  for (let i = 0; i < 5; i++) await Promise.resolve()
  trigger().focus()
}
createApp({
  render: () => h('div', { style: 'padding: 80px 200px; display: flex; gap: 40px' }, [
    h('button', { type: 'button', class: 'before' }, 'before'),
    h(Tooltip, { text: 'Filters' }, () =>
      h('button', { type: 'button', class: 'trigger', 'aria-haspopup': 'dialog', 'aria-expanded': String(open.value) }, 'Filters')),
    open.value ? h('div', { class: 'popup' }, [h('button', { type: 'button', class: 'inside' }, 'inside')]) : null,
    h('button', { type: 'button', class: 'after' }, 'after'),
  ]),
}).mount('#app')
`
const MODES = ['closeBefore', 'closeTick', 'closeChain'] as const
type Step = { tip: boolean; focused: string; visible: boolean }

/** The tip, what holds focus, and whether that focus is keyboard focus. */
const STATE = `(() => { const f = document.activeElement
  return { tip: document.querySelector('[role="tooltip"]').matches(':popover-open'), focused: f.className || '', visible: f.matches(':focus-visible') } })()`

describe('a Tooltip whose trigger opens a popup of its own that hands focus back late, mounted in a browser', () => {
  let steps: Record<string, Step>
  beforeAll(async () => {
    steps = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const out: Record<string, Step> = {}
      for (const mode of MODES) {
        const shot = async (name: string) =>
          (out[`${mode}: ${name}`] = (await page.evaluate(STATE)) as Step)
        await page.evaluate(`document.querySelector('.before').focus()`)
        await page.key('Tab')
        await shot('Tab onto the trigger')
        await page.evaluate(`window.openIt()`)
        await page.evaluate(`new Promise((r) => setTimeout(r, 50))`)
        await page.evaluate(`window.${mode}().then(() => new Promise((r) => setTimeout(r, 100)))`)
        await shot('handed back')
        await page.key('Tab')
        await page.key('Tab', 8)
        await shot('Tab away and back')
        await page.key('Tab')
      }
      return out
    })
  }, 90_000)

  for (const mode of MODES) {
    const s = (name: string) => steps[`${mode}: ${name}`]!

    it(`${mode}: keeps the tip down on the keyboard focus the popup hands back, and shows it on the next`, () => {
      expect(s('Tab onto the trigger')).toEqual({ tip: true, focused: 'trigger', visible: true })
      expect(s('handed back')).toEqual({ tip: false, focused: 'trigger', visible: true })
      expect(s('Tab away and back')).toEqual({ tip: true, focused: 'trigger', visible: true })
    })
  }
})
