// @vitest-environment node
// RadioGroup's tiles with drawings, mounted live in one browser: five tiles in one row, each drawing over its label; the
// chosen one edged and washed in the selection colour and its label in the ink; the arrows moving the choice and the focus.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import RadioGroup from '${partPath('RadioGroup.vue')}'
const shape = ref('frame')
createApp({
  render: () => h('div', { style: 'width: 480px; padding: 20px' }, [
    h(RadioGroup, { variant: 'tiles', ariaLabel: 'Start from', modelValue: shape.value, 'onUpdate:modelValue': (v) => (shape.value = v),
      options: ['empty', 'beam', 'frame', 'slab', 'solid'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })) },
      { drawing: ({ option }) => h('svg', { width: 48, height: 36, 'data-drew': option.value }) }),
  ]),
}).mount('#app')
`

type Tile = { label: string; checked: string | null; edge: string; wash: string; ink: string; top: number; drawing: number[]; title: number[] }
type Read = { selected: string; wash: string; ink: string; tiles: Tile[]; afterArrow: { tiles: Tile[]; focused: string | null }; ax: Ax }

const TILES = `[...document.querySelectorAll('[role="radio"]')].map((b) => { const s = getComputedStyle(b); const r = (x) => { const q = x.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom] };
  return { label: b.textContent.trim(), checked: b.getAttribute('aria-checked'), edge: s.borderTopColor, wash: s.backgroundColor, ink: getComputedStyle(b.querySelector('.aether-radiogroup__title')).color,
    top: Math.round(b.getBoundingClientRect().top), drawing: r(b.querySelector('.aether-radiogroup__drawing')), title: r(b.querySelector('.aether-radiogroup__title')) } })`
const TOKEN = (name: string) => `(() => { const p = document.createElement('i'); p.style.color = 'var(${name})'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c })()`

let read: Read
beforeAll(async () => {
  const app = await bundle(ENTRY, 'aether-radiogroup--figures')
  read = await withPage(app, async (page) => {
    const settle = () => page.evaluate('new Promise((r) => setTimeout(r, 300))')
    const selected = (await page.evaluate(TOKEN('--aether-selected'))) as string
    const wash = (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.backgroundColor = 'var(--aether-selected-wash)'; document.body.append(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c })()`)) as string
    const ink = (await page.evaluate(TOKEN('--aether-ink'))) as string
    await settle()
    const tiles = (await page.evaluate(TILES)) as Tile[]
    const ax = await page.ax('[role="radio"][aria-checked="true"]')
    await page.evaluate(`document.querySelector('[aria-checked="true"]').focus()`)
    await page.key('ArrowRight')
    await settle()
    const afterArrow = (await page.evaluate(`({ tiles: ${TILES}, focused: document.activeElement.getAttribute('data-rv') })`)) as Read['afterArrow']
    return { selected, wash, ink, tiles, afterArrow, ax }
  })
}, 120_000)

describe("RadioGroup's tiles with drawings, in a browser", () => {
  it('draws five tiles in one row, each drawing over its label', () => {
    expect(read.tiles.map((t) => t.label)).toEqual(['Empty', 'Beam', 'Frame', 'Slab', 'Solid'])
    expect(new Set(read.tiles.map((t) => t.top)).size).toBe(1)
    for (const t of read.tiles) expect(t.drawing[3]! <= t.title[1]! + 0.5, JSON.stringify(t)).toBe(true)
  })

  it('edges and washes the chosen tile in the selection colour, its label in the ink, and no other', () => {
    const chosen = read.tiles.filter((t) => t.checked === 'true')
    expect(chosen.map((t) => t.label)).toEqual(['Frame'])
    expect(chosen[0]).toMatchObject({ edge: read.selected, wash: read.wash, ink: read.ink })
    for (const t of read.tiles.filter((x) => x.checked !== 'true')) {
      expect(t.edge).not.toBe(read.selected)
      expect(t.wash).not.toBe(read.wash)
    }
  })

  it('names each tile by its label alone, the drawing adding nothing', () => {
    expect(read.ax?.name?.value).toBe('Frame')
    expect(axProp(read.ax, 'checked')).toBe('true')
  })

  it('moves the choice and the focus with the arrows', () => {
    expect(read.afterArrow.tiles.filter((t) => t.checked === 'true').map((t) => t.label)).toEqual(['Slab'])
    expect(read.afterArrow.focused).toBe('slab')
  })
})
