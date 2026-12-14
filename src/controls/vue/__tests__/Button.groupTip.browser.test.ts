// @vitest-environment node
// A joined row of Buttons where the kit's Tooltip wraps some of them, mounted live in a browser: each button, wrapped or
// not, draws no edge, corner or shadow of its own but the faint line after it, the last none, and all stand the strip's
// height. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** Zoom out, zoom in and fit in one strip: the first bare, the other two each in a Tooltip; and a button alone in a
 *  Tooltip outside any strip. */
const ENTRY = `
import { createApp, h } from 'vue'
import Button from '${partPath('Button.vue')}'
import Tooltip from '${partPath('Tooltip.vue')}'
const glyph = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor' }, [h('path', { d: 'M3 8h10' })])
const tool = (id, label) => h(Button, { id, label, labelHidden: true }, { icon: glyph })
createApp({
  render: () => h('div', { style: 'padding: 20px; display: flex; gap: 12px; align-items: flex-start' }, [
    h('div', { class: 'aether-button-group', id: 'strip' }, [
      tool('out', 'Zoom out'),
      h(Tooltip, { text: 'Zoom in' }, { default: () => tool('in', 'Zoom in') }),
      h(Tooltip, { text: 'Fit' }, { default: () => tool('fit', 'Fit') }),
    ]),
    h(Tooltip, { text: 'Alone' }, { default: () => tool('alone', 'Alone') }),
  ]),
}).mount('#app')
`
type Look = { top: string; right: string; radius: string; shadow: string; height: number }

describe('a joined row of Buttons, some in a Tooltip, mounted in a browser', () => {
  let looks: Record<string, Look>
  let strip: number
  beforeAll(async () => {
    ;({ looks, strip } = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const looks = (await page.evaluate(`Object.fromEntries(['out', 'in', 'fit', 'alone'].map((id) => {
        const b = document.getElementById(id), s = getComputedStyle(b)
        return [id, { top: s.borderTopWidth, right: s.borderRightWidth, radius: s.borderTopLeftRadius, shadow: s.boxShadow, height: b.getBoundingClientRect().height }]
      }))`)) as Record<string, Look>
      const strip = (await page.evaluate(`document.getElementById('strip').clientHeight`)) as number
      return { looks, strip }
    }))
  }, 90_000)

  it('draws a wrapped button as a bare one: no edge, corner or shadow, the line after it', () => {
    for (const id of ['out', 'in']) {
      expect(looks[id]!.top, id).toBe('0px')
      expect(looks[id]!.radius, id).toBe('0px')
      expect(looks[id]!.shadow, id).toBe('none')
      expect(looks[id]!.right, id).toBe('1px')
    }
  })

  it('draws no line after the last button, wrapped', () => {
    expect(looks.fit!.right).toBe('0px')
    expect(looks.fit!.top).toBe('0px')
  })

  it("stands every button the strip's height", () => {
    for (const id of ['out', 'in', 'fit']) expect(looks[id]!.height, id).toBeCloseTo(strip, 0)
  })

  it('leaves a wrapped button outside a strip with its own edge and corner', () => {
    expect(looks.alone!.top).toBe('1px')
    expect(looks.alone!.radius).not.toBe('0px')
  })
})
