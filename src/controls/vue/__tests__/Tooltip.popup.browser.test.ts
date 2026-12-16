// @vitest-environment node
// A Tooltip around a Menu's button that the caller wraps in an element of its own, mounted live in a browser: one span
// around the button, and two. While the button says its menu is open, the tip stays down on hover, on keyboard focus and
// on a finger held on the button, and on the focus the menu hands back as it closes; with the menu closed each of those
// shows it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
import Tooltip from '${partPath('Tooltip.vue')}'
const items = [{ id: 'docs', label: 'Docs' }, { id: 'theme', label: 'Theme' }]
const button = (cls, open, toggle, id) =>
  h('button', { type: 'button', class: cls, 'aria-label': 'More', 'aria-haspopup': 'menu', 'aria-expanded': String(open), 'aria-controls': id, onClick: toggle }, '...')
createApp({
  render: () => h('div', { style: 'padding: 80px 200px; display: flex; gap: 200px' }, [
    h('button', { type: 'button', class: 'before' }, 'before'),
    h(Menu, { items }, {
      trigger: ({ open, toggle, id }) => h(Tooltip, { text: 'More actions' }, () => h('span', { class: 'one' }, [button('wrap', open, toggle, id)])),
    }),
    h(Menu, { items }, {
      trigger: ({ open, toggle, id }) => h(Tooltip, { text: 'More actions' }, () => h('span', [h('span', [button('deep', open, toggle, id)])])),
    }),
  ]),
}).mount('#app')
`
const TRIGGERS = ['wrap', 'deep'] as const
type Step = { tip: boolean; menu: boolean; focused: string }

/** The tip and the menu beside a trigger, and what holds focus. */
const state = (cls: string) => `(() => { const b = document.querySelector('.${cls}'), root = b.closest('.aether-tooltip__anchor')
  return { tip: root.querySelector('[role="tooltip"]').matches(':popover-open'), menu: document.getElementById(b.getAttribute('aria-controls')).matches(':popover-open'),
    focused: document.activeElement.dataset.mid || document.activeElement.className || '' } })()`
/** A finger pressed on a trigger and held past the long press, then lifted. */
const hold = (cls: string) => `(async () => { const b = document.querySelector('.${cls}'), touch = { bubbles: true, pointerType: 'touch' }
  for (const type of ['pointerenter', 'pointerdown']) b.dispatchEvent(new PointerEvent(type, touch))
  await new Promise((r) => setTimeout(r, 700))
  for (const type of ['pointerup', 'pointerleave']) b.dispatchEvent(new PointerEvent(type, touch))
  return true })()`

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('a Tooltip around a wrapped Menu button, mounted in a browser', () => {
  let steps: Record<string, Step>
  beforeAll(async () => {
    steps = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const out: Record<string, Step> = {}
      for (const cls of TRIGGERS) {
        const shot = async (name: string) => (out[`${cls}: ${name}`] = (await page.evaluate(state(cls))) as Step)
        const at = (await page.evaluate(`(() => { const r = document.querySelector('.${cls}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)) as [number, number]
        // hover: the tip shows over a closed menu, and stays down over an open one
        await page.hover(at[0], at[1])
        await wait(600)
        await shot('hover, closed')
        await page.click(at[0], at[1])
        await page.hover(at[0], at[1] + 200)
        await page.hover(at[0], at[1])
        await wait(600)
        await shot('hover, open')
        await page.key('Escape')
        await wait(50)
        await shot('Escape')
        await page.hover(at[0], at[1] + 300)
        await page.evaluate(`document.querySelector('.${cls}').blur()`)
        // keyboard focus: Tab onto the trigger shows the tip, and not while the trigger says its menu is open
        await page.evaluate(`document.querySelector('.before').focus()`)
        await page.evaluate(`(() => { const b = document.querySelector('.${cls}'); b.tabIndex = 0; document.querySelectorAll('button').forEach((o) => { if (o !== b && o.className !== 'before') o.tabIndex = -1 }) })()`)
        await page.key('Tab')
        await shot('Tab, closed')
        await page.key('Tab', 8)
        await page.evaluate(`document.querySelector('.${cls}').setAttribute('aria-expanded', 'true')`)
        await page.key('Tab')
        await shot('Tab, expanded')
        await page.evaluate(`document.querySelector('.${cls}').setAttribute('aria-expanded', 'false')`)
        await wait(50)
        await shot('collapsed, focus kept')
        await page.key('Tab', 8)
        // a finger held on the trigger: the tip shows over a closed menu, and stays down while the trigger says it is open
        await page.evaluate(hold(cls))
        await shot('held, closed')
        await page.evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))`)
        await page.evaluate(`document.querySelector('.${cls}').setAttribute('aria-expanded', 'true')`)
        await page.evaluate(hold(cls))
        await shot('held, expanded')
        await page.evaluate(`document.querySelector('.${cls}').setAttribute('aria-expanded', 'false')`)
        await page.evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))`)
        await page.evaluate(`document.querySelectorAll('button').forEach((o) => o.removeAttribute('tabindex'))`)
      }
      return out
    })
  }, 90_000)

  for (const cls of TRIGGERS) {
    const s = (name: string) => steps[`${cls}: ${name}`]!

    it(`${cls}: shows the tip on hover over a closed menu, and keeps it down on hover while the menu is open`, () => {
      expect([s('hover, closed').tip, s('hover, closed').menu]).toEqual([true, false])
      expect([s('hover, open').tip, s('hover, open').menu, s('hover, open').focused]).toEqual([false, true, 'docs'])
    })

    it(`${cls}: keeps the tip down on the focus Escape hands back to the button`, () => {
      expect([s('Escape').tip, s('Escape').menu, s('Escape').focused]).toEqual([false, false, cls])
    })

    it(`${cls}: shows the tip on keyboard focus, and keeps it down while the button says its menu is open and as that clears`, () => {
      expect([s('Tab, closed').tip, s('Tab, closed').focused]).toEqual([true, cls])
      expect([s('Tab, expanded').tip, s('Tab, expanded').focused]).toEqual([false, cls])
      expect(s('collapsed, focus kept').tip).toBe(false)
    })

    it(`${cls}: shows the tip on a held finger, and keeps it down while the button says its menu is open`, () => {
      expect(s('held, closed').tip).toBe(true)
      expect(s('held, expanded').tip).toBe(false)
    })
  }
})
