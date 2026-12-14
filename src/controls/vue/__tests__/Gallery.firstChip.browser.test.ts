// @vitest-environment node
// Gallery's firstChipOpens, mounted live in a browser: the card under the pointer fills its first chip, the one a press
// on the card opens, until the pointer is on a chip of its own; a press on the card reports that chip. A Gallery without
// it fills no chip on the card's hover and reports the card. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Gallery from '${partPath('Gallery.vue')}'
window.events = []
const chips = (...v) => v.map((value) => ({ value, label: value }))
const gallery = (first, id) => h(Gallery, { id, firstChipOpens: first, families: [{ id: 'maps', title: 'Maps' }],
  items: [{ id: 'coast', family: 'maps', title: 'Coastline', line: 'Elevation along a shore.', chips: chips('elevation', 'slope', 'tide') }],
  onOpen: (c) => window.events.push(id + ' open ' + c), onChip: (c, v) => window.events.push(id + ' chip ' + c + ' ' + v) })
createApp({ render: () => h('div', { style: 'width: 400px; padding: 20px' }, [gallery(true, 'first'), gallery(false, 'plain')]) }).mount('#app')
`
type Read = { selected: string; first: { card: string[]; chip: string[] }; plain: { card: string[] }; events: string[] }

describe("Gallery's firstChipOpens, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-gallery__chips'),
      async (page) => {
        const at = async (sel: string, i = 0) =>
          (await page.evaluate(`(() => { const b = document.querySelectorAll(${JSON.stringify(sel)})[${i}].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`)) as [number, number]
        const fills = (g: string) => `[...document.querySelectorAll('#${g} .aether-chip')].map((e) => getComputedStyle(e).backgroundColor)`
        const settle = (ms = 350) => page.evaluate(`new Promise((r) => setTimeout(r, ${ms}))`)
        await settle(1200)
        const selected = (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'var(--aether-selected)'; document.body.append(p); return getComputedStyle(p).color })()`)) as string
        await page.hover(...(await at('#first .aether-gallery__title')))
        await settle()
        const card = (await page.evaluate(fills('first'))) as string[]
        await page.hover(...(await at('#first .aether-chip', 2)))
        await settle()
        const chip = (await page.evaluate(fills('first'))) as string[]
        await page.hover(...(await at('#plain .aether-gallery__title')))
        await settle()
        const plain = (await page.evaluate(fills('plain'))) as string[]
        await page.click(...(await at('#first .aether-gallery__title')))
        await page.click(...(await at('#plain .aether-gallery__title')))
        return { selected, first: { card, chip }, plain: { card: plain }, events: (await page.evaluate('window.events')) as string[] }
      },
      { width: 500, height: 900 },
    )
  }, 90_000)

  it('fills the first chip on the card hover, and the chip under the pointer in its place', () => {
    expect(read.first.card.map((c) => c === read.selected)).toEqual([true, false, false])
    expect(read.first.chip.map((c) => c === read.selected)).toEqual([false, false, true])
  })

  it('reports a press on the card as its first chip', () => {
    expect(read.events[0]).toBe('first chip coast elevation')
  })

  it('without it, fills no chip on the card hover and reports the card', () => {
    expect(read.plain.card.map((c) => c === read.selected)).toEqual([false, false, false])
    expect(read.events[1]).toBe('plain open coast')
  })
})
