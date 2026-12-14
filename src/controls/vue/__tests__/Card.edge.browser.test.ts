// @vitest-environment node
// Card's accent rule and dashed edge, mounted live in a browser, beside a plain card that keeps its edge. See
// browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Card from '${partPath('Card.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 20px; display: grid; gap: 12px; width: 300px' }, [
    h(Card, { id: 'plain' }, () => 'Plain'),
    h(Card, { id: 'notice', accent: 'danger' }, () => 'The engine refused this model'),
    h(Card, { id: 'drop', dashed: true }, () => 'Drop a file here'),
  ]),
}).mount('#app')
`
type Edge = { start: string; startWidth: string; top: string; topStyle: string; startStyle: string; text: number }

describe("Card's accent rule and dashed edge, mounted in a browser", () => {
  let edges: Record<string, Edge>
  let tones: Record<string, string>
  beforeAll(async () => {
    ;({ edges, tones } = await withPage(await bundle(ENTRY, 'aether-card'), async (page) => {
      const edges = (await page.evaluate(`Object.fromEntries(['plain', 'notice', 'drop'].map((id) => {
        const c = document.getElementById(id), s = getComputedStyle(c), r = document.createRange(); r.selectNodeContents(c)
        return [id, { start: s.borderLeftColor, startWidth: s.borderLeftWidth, top: s.borderTopColor, topStyle: s.borderTopStyle, startStyle: s.borderLeftStyle,
          text: r.getBoundingClientRect().left - c.getBoundingClientRect().left }]
      }))`)) as Record<string, Edge>
      const tones = (await page.evaluate(`(() => { const p = document.createElement('i'); document.body.append(p)
        const read = (v) => { p.style.color = v; return getComputedStyle(p).color }
        return { danger: read('var(--aether-tone-danger)'), strong: read('var(--aether-line-strong)') } })()`)) as Record<string, string>
      return { edges, tones }
    }))
  }, 90_000)

  it('draws a 3px rule of the tone down the start edge, the words where a plain card has them', () => {
    expect(edges.notice!.startWidth).toBe('3px')
    expect(edges.notice!.start).toBe(tones.danger)
    expect(edges.notice!.top).toBe(edges.plain!.top)
    expect(edges.notice!.text).toBeCloseTo(edges.plain!.text, 0)
  })

  it('draws a dashed edge in the strong line, and leaves a plain card solid', () => {
    expect(edges.drop!.topStyle).toBe('dashed')
    expect(edges.drop!.top).toBe(tones.strong)
    expect(edges.plain!.topStyle).toBe('solid')
    expect(edges.plain!.startWidth).toBe('1px')
  })
})
