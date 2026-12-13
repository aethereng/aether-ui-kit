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
  h('span', { id: size + '-group', class: ['aether-button-group', size === 'tool' && 'aether-button-group--tool'], role: 'group', 'aria-label': 'View' }, [
    h(Button, { id: size + '-fit', label: 'Fit', labelHidden: true }, { icon }),
    h(Button, { id: size + '-layers', label: 'Layers', labelHidden: true }, { icon }),
  ]),
  h(RadioGroup, {
    id: size + '-kind', variant: 'joined', size: size === 'tool' ? 'tool' : undefined, modelValue: 'scene', ariaLabel: 'Kind',
    options: [{ value: 'scene', label: 'Scene' }, { value: 'table', label: 'Table' }],
  }),
])
createApp({ render: () => h('div', [row('default'), row('tool')]) }).mount('#app')
`
const IDS = ['group', 'fit', 'layers', 'kind'].flatMap((part) => ['default', 'tool'].map((size) => `${size}-${part}`))

type Box = { top: number; height: number; width: number }
type Read = { tokens: { usual: number; tool: number; icon: number }; boxes: Record<string, Box>; icons: Record<string, number> }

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
      return { tokens, boxes, icons }
    })
  }, 90_000)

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
