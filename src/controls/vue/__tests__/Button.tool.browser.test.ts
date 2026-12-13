// @vitest-environment node
// The tool size of a joined strip, mounted live in a browser: an .aether-button-group of class aether-button-group--tool
// and a joined RadioGroup of size tool beside it, against the default strip and RadioGroup at the button height. See
// browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** Two rows, each a group of two icon Buttons beside a joined RadioGroup: at the default size, and at the tool size. */
const ENTRY = `
import { createApp, h } from 'vue'
import Button from '${partPath('Button.vue')}'
import RadioGroup from '${partPath('RadioGroup.vue')}'
const icon = () => h('svg', { viewBox: '0 0 16 16' }, [h('path', { d: 'M2 8h12' })])
const row = (size) => h('div', { style: 'display: flex; gap: 8px; align-items: center; margin: 12px' }, [
  h('span', { id: size + '-group', class: ['aether-button-group', size !== 'default' && 'aether-button-group--tool', size === 'float' && 'aether-button-group--float'], role: 'group', 'aria-label': 'View' }, [
    h(Button, { id: size + '-fit', label: 'Fit', labelHidden: true }, { icon }),
    h(Button, { id: size + '-layers', label: 'Layers', labelHidden: true }, { icon }),
  ]),
  h(RadioGroup, {
    id: size + '-kind', variant: 'joined', size: size !== 'default' ? 'tool' : undefined, float: size === 'float', modelValue: 'scene', ariaLabel: 'Kind',
    options: [{ value: 'scene', label: 'Scene' }, { value: 'table', label: 'Table' }],
  }),
])
createApp({ render: () => h('div', [row('default'), row('tool'), row('float')]) }).mount('#app')
`
const IDS = ['group', 'fit', 'layers', 'kind'].flatMap((part) => ['default', 'tool', 'float'].map((size) => `${size}-${part}`))
const STRIPS = ['default-group', 'default-kind', 'tool-group', 'tool-kind', 'float-group', 'float-kind']
/* A token's shadow as the browser computes it, read from a probe drawn with it, beside each strip's own. */
const SHADOWS = `(() => {
  const of = (token) => { const p = document.createElement('div'); p.style.boxShadow = 'var(' + token + ')'; document.body.append(p); const v = getComputedStyle(p).boxShadow; p.remove(); return v }
  return { usual: of('--aether-shadow'), float: of('--aether-shadow-float'), strips: Object.fromEntries(${JSON.stringify(STRIPS)}.map((id) => [id, getComputedStyle(document.getElementById(id)).boxShadow])) }
})()`

type Box = { top: number; height: number; width: number }
type Shadows = { usual: string; float: string; strips: Record<string, string> }
type Read = { tokens: { usual: number; tool: number; icon: number }; boxes: Record<string, Box>; icons: Record<string, number>; shadows: Shadows }

describe('the tool size of a joined strip, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-button-group'), async (page) => {
      const tokens = (await page.evaluate(
        `(() => { const s = getComputedStyle(document.documentElement); const n = (t) => parseFloat(s.getPropertyValue(t)); return { usual: n('--aether-button-height'), tool: n('--aether-button-height-tool'), icon: n('--aether-icon-size-tool') } })()`,
      )) as Read['tokens']
      const boxes = (await page.evaluate(
        `Object.fromEntries(${JSON.stringify(IDS)}.map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [id, { top: r.top, height: r.height, width: r.width }] }))`,
      )) as Read['boxes']
      const icons = (await page.evaluate(
        `Object.fromEntries(['default-fit', 'tool-fit'].map((id) => [id, document.getElementById(id).querySelector('svg').getBoundingClientRect().height]))`,
      )) as Read['icons']
      const shadows = (await page.evaluate(SHADOWS)) as Shadows
      return { tokens, boxes, icons, shadows }
    })
  }, 90_000)

  it('lifts a float strip and the float RadioGroup beside it with the float shadow, and leaves the others on the usual one', () => {
    const { usual, float, strips } = read.shadows
    expect(float).not.toBe('none')
    expect(float).not.toBe(usual)
    expect(strips['float-group']).toBe(float)
    expect(strips['float-kind']).toBe(float)
    for (const id of ['default-group', 'default-kind', 'tool-group', 'tool-kind']) expect(strips[id], id).toBe(usual)
  })

  it('stands a float strip at the tool size, as the tool strip does', () => {
    expect(read.boxes['float-group']!.height).toBeCloseTo(read.boxes['tool-group']!.height, 0)
    expect(read.boxes['float-kind']!.height).toBeCloseTo(read.boxes['tool-kind']!.height, 0)
  })

  it('draws the strip and the RadioGroup beside it at the tool height, level with each other', () => {
    expect(read.tokens.tool).toBeGreaterThan(read.tokens.usual)
    expect(read.boxes['tool-group']!.height).toBeCloseTo(read.tokens.tool, 0)
    expect(read.boxes['tool-kind']!.height).toBeCloseTo(read.tokens.tool, 0)
    expect(read.boxes['tool-kind']!.top).toBeCloseTo(read.boxes['tool-group']!.top, 0)
  })

  it('draws an icon Button in the tool strip as a square of the tool height around the tool icon', () => {
    for (const id of ['tool-fit', 'tool-layers']) expect(read.boxes[id]!.width, id).toBeCloseTo(read.tokens.tool, 0)
    expect(read.icons['tool-fit']).toBeCloseTo(read.tokens.icon, 0)
  })

  it('leaves the default strip and RadioGroup at the button height', () => {
    expect(read.boxes['default-group']!.height).toBeCloseTo(read.tokens.usual, 0)
    expect(read.boxes['default-kind']!.height).toBeCloseTo(read.tokens.usual, 0)
    expect(read.boxes['default-fit']!.width).toBeCloseTo(read.tokens.usual, 0)
  })
})
