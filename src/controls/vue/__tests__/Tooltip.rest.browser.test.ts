// @vitest-environment node
// What a Tooltip costs before it is used, mounted live in a browser: a table can hold several hundred, most never
// reached. At rest a tip names no anchor, watches nothing and hears four events; the first pointer, press or focus
// arms it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const N = 50
/* The counts are taken by wrapping the browser's own constructors before the app mounts, so they see every
   observer and listener a tip makes, whatever makes it. */
const ENTRY = `
import { createApp, h } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
const count = { observers: 0, listeners: new Map() }
const MO = window.MutationObserver
window.MutationObserver = class extends MO { constructor(cb) { super(cb); count.observers++ } }
const add = EventTarget.prototype.addEventListener
EventTarget.prototype.addEventListener = function (type, fn, opts) {
  if (this instanceof Element && this.classList.contains('aether-tooltip__anchor')) count.listeners.set(this, (count.listeners.get(this) ?? 0) + 1)
  return add.call(this, type, fn, opts)
}
window.read = () => {
  const anchors = [...document.querySelectorAll('.aether-tooltip__anchor')]
  return {
    tips: document.querySelectorAll('[role="tooltip"]').length,
    described: anchors.filter((a) => a.firstElementChild.getAttribute('aria-describedby') === a.querySelector('[role="tooltip"]').id).length,
    named: anchors.filter((a) => a.firstElementChild.style.getPropertyValue('anchor-name') !== '').length,
    observers: count.observers,
    listeners: anchors.map((a) => count.listeners.get(a) ?? 0),
  }
}
createApp({
  render: () => h('div', { style: 'display: flex; flex-wrap: wrap; gap: 4px; padding: 40px' },
    Array.from({ length: ${N} }, (_, i) => h(Tooltip, { text: 'Row ' + i + ' in full' }, () => h('button', { id: 'b' + i }, 'Row ' + i)))),
}).mount('#app')
`
type Read = { tips: number; described: number; named: number; observers: number; listeners: number[] }

describe('a Tooltip at rest, mounted in a browser', () => {
  let rest: Read, used: Read, open: boolean
  beforeAll(async () => {
    ;({ rest, used, open } = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const rest = (await page.evaluate('window.read()')) as Read
      const box = (await page.evaluate(`(() => { const r = document.getElementById('b3').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)) as [number, number]
      await page.hover(box[0], box[1])
      await page.evaluate('new Promise((r) => setTimeout(r, 500))')
      const open = (await page.evaluate(`document.getElementById('b3').parentElement.querySelector('[role="tooltip"]').matches(':popover-open')`)) as boolean
      return { rest, used: (await page.evaluate('window.read()')) as Read, open }
    }))
  }, 60000)

  it('draws every surface and describes every trigger, as a screen reader reads them without moving focus', () => {
    expect([rest.tips, rest.described]).toEqual([N, N])
  })

  it('names no anchor, makes no observer, and puts four listeners on each wrapper', () => {
    expect([rest.named, rest.observers]).toEqual([0, 0])
    expect(new Set(rest.listeners)).toEqual(new Set([4]))
  })

  it('arms the one a pointer reaches: it opens on its trigger as its anchor, watched, with all its listeners', () => {
    expect(open).toBe(true)
    expect([used.named, used.observers]).toEqual([1, 1])
    expect(used.listeners.filter((n) => n > 4)).toHaveLength(1)
    expect(used.listeners.filter((n) => n === 4)).toHaveLength(N - 1)
  })
})
