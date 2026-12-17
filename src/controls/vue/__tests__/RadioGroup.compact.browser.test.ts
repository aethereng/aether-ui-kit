// @vitest-environment node
// RadioGroup's compact tiles, mounted live in one browser: seven kinds of section as a row of small squares, each its icon
// alone. In the 286 px a record panel's picker row has beside a 340 px side pane, the seven stand in one row; in 150 px
// they wrap into rows of the same squares. The chosen square is edged and washed in the selection colour; keyboard focus
// draws the ring and opens the Tooltip that names the option. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import RadioGroup from '${partPath('RadioGroup.vue')}'
const kind = ref('i')
const options = ['I section', 'Rectangle', 'Circle', 'Circular hollow', 'Rectangular hollow', 'Channel', 'Lipped channel']
  .map((label, n) => ({ value: n === 0 ? 'i' : 'k' + n, label, icon: 'M4 4h16v16H4z' }))
const group = (width, cls) => h('div', { class: cls, style: 'width: ' + width + 'px; padding: 12px' }, [
  h(RadioGroup, { variant: 'tiles', size: 'compact', ariaLabel: 'Section ' + cls, modelValue: kind.value, 'onUpdate:modelValue': (v) => (kind.value = v), options }),
])
createApp({ render: () => h('div', [group(286, 'wide'), group(150, 'narrow')]) }).mount('#app')
`

type Square = { name: string; checked: string | null; box: number[]; icon: number[]; edge: string; wash: string }
type Read = { selected: string; wash: string; wide: Square[]; narrow: Square[]; focus: { ring: string; offset: string; tip: string | null; on: string | null }; ax: Ax }

const SQUARES = (cls: string) => `[...document.querySelectorAll('.${cls} [role="radio"]')].map((b) => { const s = getComputedStyle(b); const r = (x) => { const q = x.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)] };
  return { name: b.getAttribute('aria-label'), checked: b.getAttribute('aria-checked'), box: r(b), icon: r(b.querySelector('svg')), edge: s.borderTopColor, wash: s.backgroundColor } })`
const COLOUR = (prop: string, name: string) => `(() => { const p = document.createElement('i'); p.style.${prop} = 'var(${name})'; document.body.append(p); const c = getComputedStyle(p).${prop}; p.remove(); return c })()`

let read: Read
beforeAll(async () => {
  const app = await bundle(ENTRY, 'aether-radiogroup--compact')
  read = await withPage(app, async (page) => {
    const settle = () => page.evaluate('new Promise((r) => setTimeout(r, 300))')
    await settle()
    const selected = (await page.evaluate(COLOUR('borderTopColor', '--aether-selected'))) as string
    const wash = (await page.evaluate(COLOUR('backgroundColor', '--aether-selected-wash'))) as string
    const wide = (await page.evaluate(SQUARES('wide'))) as Square[]
    const narrow = (await page.evaluate(SQUARES('narrow'))) as Square[]
    const ax = await page.ax('.wide [role="radio"][aria-checked="true"]')
    await page.evaluate(`document.querySelector('.wide [role="radio"][aria-checked="true"]').focus()`)
    await page.key('ArrowRight')
    await page.evaluate('new Promise((r) => setTimeout(r, 900))')
    const focus = (await page.evaluate(`(() => { const b = document.activeElement, s = getComputedStyle(b); const t = [...document.querySelectorAll('[role="tooltip"]')].find((e) => e.matches(':popover-open'));
      return { ring: s.outlineStyle + ' ' + s.outlineWidth, offset: s.outlineOffset, tip: t ? t.textContent.trim() : null, on: b.getAttribute('aria-label') } })()`)) as Read['focus']
    return { selected, wash, wide, narrow, focus, ax }
  })
}, 120_000)

describe("RadioGroup's compact tiles, in a browser", () => {
  it('stands seven squares of the tool height in one row in a record panel’s picker row, each its icon at the tool icon size', () => {
    expect(read.wide.map((s) => s.name)).toEqual(['I section', 'Rectangle', 'Circle', 'Circular hollow', 'Rectangular hollow', 'Channel', 'Lipped channel'])
    expect(new Set(read.wide.map((s) => s.box[1])).size, 'one row').toBe(1)
    for (const s of read.wide) expect([s.box[2], s.box[3], s.icon[2], s.icon[3]], s.name!).toEqual([33, 33, 20, 20])
    for (let i = 1; i < read.wide.length; i++) expect(read.wide[i]!.box[0]! - read.wide[i - 1]!.box[0]! - 33, 'the gap').toBe(4)
    for (const s of read.wide) {
      const middle = (b: number[]) => [b[0]! + b[2]! / 2, b[1]! + b[3]! / 2]
      expect(middle(s.icon).map((v, i) => Math.abs(v - middle(s.box)[i]!) <= 0.5), `${s.name} icon centred`).toEqual([true, true])
    }
  })

  it('wraps into rows of the same squares where the row runs out of room', () => {
    const tops = [...new Set(read.narrow.map((s) => s.box[1]))]
    expect(tops.length, 'more than one row').toBeGreaterThan(1)
    expect(read.narrow.every((s) => s.box[2] === 33 && s.box[3] === 33)).toBe(true)
    expect(read.narrow.map((s) => s.box[0]).filter((x) => x === read.narrow[0]!.box[0]).length, 'each row starts at the left edge').toBe(tops.length)
  })

  it('edges and washes the chosen square in the selection colour, and no other', () => {
    expect(read.wide.filter((s) => s.checked === 'true').map((s) => s.name)).toEqual(['I section'])
    expect(read.wide[0]).toMatchObject({ edge: read.selected, wash: read.wash })
    for (const s of read.wide.slice(1)) expect([s.edge === read.selected, s.wash === read.wash]).toEqual([false, false])
  })

  it('names the square by its label, and the keyboard moves the choice with the ring 1 px out and the Tooltip naming it', () => {
    expect(read.ax?.name?.value).toBe('I section')
    expect(axProp(read.ax, 'checked')).toBe('true')
    expect(read.focus).toEqual({ ring: 'solid 2px', offset: '1px', tip: 'Rectangle', on: 'Rectangle' })
  })
})
