// @vitest-environment node
// Gallery's chips and compact tiles, mounted live in one browser: a card's chips quiet at rest, raised with the card under
// the pointer and the keyboard, the chip under either filled; a press on a chip and one on the card reported apart, a
// press between the chips opening the card; tiles that share one row and draw the drawing over the title when narrow;
// and under touch emulation at a phone's width, the chips shown with no hover and the tiles three to a row.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Gallery from '${partPath('Gallery.vue')}'
window.events = []
const chips = (...v) => v.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))
const items = [
  { id: 'coast', family: 'maps', title: 'Coastline', line: 'Elevation along a shore.', chips: chips('elevation', 'slope', 'tide') },
  { id: 'valley', family: 'maps', title: 'River valley', line: 'Rainfall by month.', chips: chips('rainfall', 'runoff') },
  { id: 'ridge', family: 'maps', title: 'Ridge walk', line: 'A day on foot.' },
  ...['blank', 'shore', 'basin', 'contours', 'route', 'file'].map((id) => ({ id, family: 'start', title: id === 'file' ? 'Open a file' : id })),
]
createApp({
  render: () => h('div', { id: 'holder', style: 'width: 890px; padding: 20px' }, [
    h(Gallery, { families: [{ id: 'maps', title: 'Maps' }, { id: 'start', title: 'Start', compact: true }], items,
      onOpen: (id) => window.events.push('open ' + id), onChip: (id, c) => window.events.push('chip ' + id + ' ' + c) },
      { drawing: ({ item }) => h('svg', { width: 48, height: 36, 'data-drew': item.id }) }),
  ]),
}).mount('#app')
`

type Look = { bg: string; color: string; shadow: string; border: string; visible: boolean }
type Read = {
  selected: string
  rest: Look[]
  cardHover: Look[]
  chipHover: Look[]
  focus: { name: string; visible: boolean; lifted: string; chips: Look[] }
  events: string[]
  narrow: { top: number; left: number; drawing: number[]; title: number[] }[]
  wide: { top: number; left: number; drawing: number[]; title: number[] }[]
  phone: { hover: boolean; chips: Look[]; tiles: { top: number; left: number; drawing: number[]; title: number[] }[] }
}

const LOOKS = `[...document.querySelectorAll('[data-card="coast"] .aether-chip')].map((e) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect();
  return { bg: s.backgroundColor, color: s.color, shadow: s.boxShadow, border: s.borderTopColor, visible: s.visibility === 'visible' && s.opacity === '1' && b.height > 0 } })`
const TILES = `[...document.querySelectorAll('.aether-gallery__card--compact')].map((e) => { const r = (x) => { const b = x.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom] }; const b = e.getBoundingClientRect();
  return { top: Math.round(b.top), left: Math.round(b.left), drawing: r(e.querySelector('.aether-gallery__drawing')), title: r(e.querySelector('.aether-gallery__tile-title')) } })`
const middle = (sel: string, i = 0) => `(() => { const b = document.querySelectorAll(${JSON.stringify(sel)})[${i}].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`

let read: Read
beforeAll(async () => {
  const app = await bundle(ENTRY, 'aether-gallery__chips')
  read = await withPage(
    app,
    async (page) => {
      const at = async (expr: string) => (await page.evaluate(expr)) as [number, number]
      // past the cards' entrance and the chips' 0.2 s transitions, so a read is of where a look settles
      const settle = (ms = 350) => page.evaluate(`new Promise((r) => setTimeout(r, ${ms}))`)
      await settle(1200)
      const selected = (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'var(--aether-selected)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })()`)) as string
      await page.hover(2, 2)
      await settle()
      const rest = (await page.evaluate(LOOKS)) as Look[]
      const title = await at(middle('[data-card="coast"] .aether-gallery__title'))
      await page.hover(...title)
      await settle()
      const cardHover = (await page.evaluate(LOOKS)) as Look[]
      await page.hover(...(await at(middle('[data-card="coast"] .aether-chip', 1))))
      await settle()
      const chipHover = (await page.evaluate(LOOKS)) as Look[]
      await page.hover(2, 2)
      await page.evaluate(`document.querySelector('[data-card="coast"] .aether-gallery__open').focus({ focusVisible: true })`)
      await page.key('Tab')
      await settle()
      const focus = (await page.evaluate(`({ name: document.activeElement.textContent, visible: document.activeElement.matches(':focus-visible'),
        lifted: getComputedStyle(document.querySelector('[data-card="coast"]')).transform, chips: ${LOOKS} })`)) as Read['focus']
      await page.click(...(await at(middle('[data-card="coast"] .aether-chip', 0))))
      await page.click(...title)
      // a point in the chip row's own padding, past its last chip: the stretched button takes it
      const pad = await at(`(() => { const b = document.querySelector('[data-card="valley"] [data-card-chips]').getBoundingClientRect(); return [b.right - 8, b.bottom - 4] })()`)
      await page.click(...pad)
      const events = (await page.evaluate('window.events')) as string[]
      const narrow = (await page.evaluate(TILES)) as Read['narrow']
      await page.evaluate(`document.getElementById('holder').style.width = '1152px'`)
      await page.hover(2, 2)
      const wide = (await page.evaluate(TILES)) as Read['wide']
      await page.evaluate(`document.getElementById('holder').style.width = 'auto'`)
      await page.touch(true)
      await page.viewport(375, 812)
      await settle(1200)
      const phone = (await page.evaluate(`({ hover: matchMedia('(hover: hover)').matches, chips: ${LOOKS}, tiles: ${TILES} })`)) as Read['phone']
      return { selected, rest, cardHover, chipHover, focus, events, narrow, wide, phone }
    },
    { width: 1440, height: 1100 },
  )
}, 120_000)

describe("Gallery's chips, in a browser", () => {
  it('rest quiet: no fill and no shadow, shown', () => {
    expect(read.rest).toHaveLength(3)
    for (const c of read.rest) expect(c).toMatchObject({ bg: 'rgba(0, 0, 0, 0)', shadow: 'none', visible: true })
  })

  it('rise with the card under the pointer, none filled', () => {
    for (const [i, c] of read.cardHover.entries()) {
      expect(c.shadow, 'raised').not.toBe('none')
      expect(c.bg).not.toBe(read.rest[i]!.bg)
      expect(c.bg).not.toBe(read.selected)
    }
  })

  it('fill the chip under the pointer with the selection colour, and only it', () => {
    expect(read.chipHover.map((c) => c.bg === read.selected)).toEqual([false, true, false])
  })

  it('rise for the keyboard, with the chip it reached filled and the card lifted', () => {
    expect(read.focus).toMatchObject({ name: 'Elevation', visible: true })
    expect(read.focus.lifted).not.toBe('none')
    expect(read.focus.chips.map((c) => c.bg === read.selected)).toEqual([true, false, false])
    expect(read.focus.chips[1]!.shadow).not.toBe('none')
  })

  it('report a chip apart from its card, and a press between the chips opens the card', () => {
    expect(read.events).toEqual(['chip coast elevation', 'open coast', 'open valley'])
  })

  it('show under touch, with no hover, in their resting look', () => {
    expect(read.phone.hover, 'precondition: touch emulation turned hover off').toBe(false)
    for (const c of read.phone.chips) expect(c).toMatchObject({ visible: true, shadow: 'none', bg: 'rgba(0, 0, 0, 0)' })
  })
})

describe("Gallery's compact tiles, in a browser", () => {
  const rows = (t: Read['narrow']) => new Set(t.map((x) => x.top)).size
  const over = (t: Read['narrow'][number]) => t.drawing[3]! <= t.title[1]! + 0.5
  const beside = (t: Read['narrow'][number]) => t.drawing[2]! <= t.title[0]! + 0.5

  it('share one row in an 850px column, each drawing over its title', () => {
    expect(read.narrow).toHaveLength(6)
    expect(rows(read.narrow)).toBe(1)
    for (const t of read.narrow) expect(over(t), JSON.stringify(t)).toBe(true)
  })

  it('share one row at 1112px, each drawing beside its title', () => {
    expect(rows(read.wide)).toBe(1)
    for (const t of read.wide) expect(beside(t), JSON.stringify(t)).toBe(true)
  })

  it('go three to a row at a phone width, drawing over title', () => {
    expect(rows(read.phone.tiles)).toBe(2)
    expect(new Set(read.phone.tiles.map((x) => x.left)).size).toBe(3)
    for (const t of read.phone.tiles) expect(over(t)).toBe(true)
  })
})
