// @vitest-environment node
// The gallery's command chips on a phone, mounted live in a browser: the row wraps, each hint opens on keyboard focus,
// none covers the chip it describes, and the hints open below, so the last row's hint lies over no chip. A hint above the
// last chip once lay over the chip in the row above it. A first row's hint lying over the row below while it is open is
// the tooltip's designed behaviour. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import ChipExample from '${partPath('../../gallery/examples/ChipExample.vue')}'
// in the gallery's card on a phone: its content starts 45 px in and is about 270 px wide; 240 makes the row wrap here too
createApp({ render: () => h('div', { style: 'margin-left: 45px; width: 240px' }, h(ChipExample)) }).mount('#app')
`
type Box = { left: number; right: number; top: number; bottom: number }
type Read = { vw: number; rows: number; chips: { label: string; box: Box }[]; tips: { label: string; tip: Box | null }[] }

/** In the page: the command group's chips, then each one focused by Tab from the one before it and its open tip's box. */
const GROUP = `[...document.querySelectorAll('[aria-label="What was found"]')][0]`

describe('the gallery’s command chips on a phone, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-chip'),
      async (page) => {
        const box = `(e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }`
        const chips = (await page.evaluate(`[...${GROUP}.querySelectorAll('button')].map((b) => ({ label: b.textContent.trim(), box: (${box})(b) }))`)) as Read['chips']
        const tips: Read['tips'] = []
        for (let i = 0; i < chips.length; i++) {
          // Tab from the element before the chip, so the focus is the keyboard's and opens the hint
          await page.evaluate(`(() => { const all = [...document.querySelectorAll('button, a[href], input, [tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled)
            const t = [...${GROUP}.querySelectorAll('button')][${i}]; all[all.indexOf(t) - 1].focus(); return true })()`)
          await page.key('Tab')
          await page.evaluate(`new Promise((r) => setTimeout(r, 100))`)
          tips.push({ label: chips[i]!.label, tip: (await page.evaluate(`(() => { const t = [...document.querySelectorAll('[role="tooltip"]')].find((e) => e.matches(':popover-open')); return t ? (${box})(t) : null })()`)) as Box | null })
        }
        const vw = (await page.evaluate(`document.documentElement.clientWidth`)) as number
        return { vw, rows: new Set(chips.map((c) => Math.round(c.box.top))).size, chips, tips }
      },
      { width: 360, height: 900 },
    )
  }, 90_000)

  const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

  it('wraps the group at 360 px, and every hint opens on keyboard focus', () => {
    expect(read.vw).toBe(360)
    expect(read.rows).toBeGreaterThan(1)
    expect(read.tips.map((t) => [t.label, t.tip !== null])).toEqual(read.chips.map((c) => [c.label, true]))
  })

  it('never covers the chip a hint describes', () => {
    expect(read.tips.filter((t, i) => overlaps(t.tip!, read.chips[i]!.box)).map((t) => t.label)).toEqual([])
  })

  it('lays the hint of a chip in the last row over no chip of its group', () => {
    const last = Math.max(...read.chips.map((c) => Math.round(c.box.top)))
    const covered = read.tips
      .filter((_, i) => Math.round(read.chips[i]!.box.top) === last)
      .flatMap((t) => read.chips.filter((c) => overlaps(t.tip!, c.box)).map((c) => `${t.label} over ${c.label}`))
    expect(covered).toEqual([])
  })
})
