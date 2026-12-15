// @vitest-environment node
// Select's compact size and its chevron, drawn in a browser: a compact Select stands at a button's height, text and corner
// beside an icon Button, a Select of the default size keeps the field's, and under touch emulation the compact one takes
// the field's touch size. Both draw the disclosure as a 16px chevron masked from one path. See browserPage.ts for why this
// runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Select from '${partPath('Select.vue')}'
import Button from '${partPath('Button.vue')}'
const options = [{ value: 'lin', label: 'Linear static' }, { value: 'nl', label: 'Nonlinear static' }]
createApp({
  render: () => h('div', { style: 'width: 320px; padding: 20px; display: grid; gap: 12px' }, [
    h('div', { style: 'display: flex; gap: 6px; align-items: center' }, [
      h(Select, { id: 'compact', size: 'compact', modelValue: 'lin', options, 'aria-label': 'Analysis' }),
      h(Button, { id: 'gear', label: 'Settings', labelHidden: true }, { icon: () => h('svg', { width: 16, height: 16 }) }),
    ]),
    h(Select, { id: 'field', modelValue: 'lin', options, 'aria-label': 'Analysis' }),
  ]),
}).mount('#app')
`

type Box = { height: number; width: number; font: string; radius: string; icon: { width: string; mask: string } }
const BOX = (id: string) => `(() => { const e = document.getElementById(${JSON.stringify(id)}); const s = getComputedStyle(e); const i = getComputedStyle(e, '::picker-icon'); const b = e.getBoundingClientRect();
  return { height: b.height, width: b.width, font: s.fontSize, radius: s.borderTopLeftRadius, icon: { width: i.width, mask: i.maskImage } } })()`

let read: { compact: Box; gear: number; field: Box; touch: Box }
beforeAll(async () => {
  const app = await bundle(ENTRY, 'aether-select--compact')
  read = await withPage(app, async (page) => {
    const compact = (await page.evaluate(BOX('compact'))) as Box
    const gear = (await page.evaluate(`document.getElementById('gear').getBoundingClientRect().height`)) as number
    const field = (await page.evaluate(BOX('field'))) as Box
    await page.touch(true)
    const touch = (await page.evaluate(BOX('compact'))) as Box
    return { compact, gear, field, touch }
  })
}, 120_000)

describe("Select's compact size and chevron, in a browser", () => {
  it("stands at a button's height, text and corner, level with the icon Button beside it", () => {
    expect(read.compact).toMatchObject({ height: 29, font: '12.5px', radius: '8px' })
    expect(read.gear).toBe(read.compact.height)
  })

  it('is as wide as its chosen option where the default size fills its holder', () => {
    expect(read.field.width).toBe(320)
    expect(read.compact.width).toBeLessThan(read.field.width / 2)
  })

  it("keeps the field's height, text and corner at the default size, the corner the control step a button's is", () => {
    expect(read.field).toMatchObject({ height: 32, font: '13.5px', radius: read.compact.radius })
  })

  it("takes the field's touch size under a coarse pointer", () => {
    expect(read.touch).toMatchObject({ height: 44, font: '16px' })
  })

  it('draws the disclosure as a 16px chevron at either size', () => {
    for (const b of [read.compact, read.field]) {
      expect(b.icon.width).toBe('16px')
      expect(b.icon.mask).toContain('M4.5 6.5l3.5 3.5 3.5-3.5')
    }
  })
})
