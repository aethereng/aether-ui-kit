// @vitest-environment node
// Badge's still dot and its wrap, mounted live in a browser: the dot's size, colour and stillness beside the live dot, and
// words that break in a narrow box beside a badge that keeps to one line. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const LONG = 'Free to turn at the end of the beam'
const ENTRY = `
import { createApp, h } from 'vue'
import Badge from '${partPath('Badge.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 20px; display: grid; gap: 12px; justify-items: start' }, [
    h(Badge, { id: 'still', tone: 'danger', bare: true, dot: true }, () => 'Refused'),
    h(Badge, { id: 'live', tone: 'danger', bare: true, live: true }, () => 'Playing'),
    h('div', { style: 'width: 90px' }, [h(Badge, { id: 'wrapped', wrap: true, dot: true }, () => '${LONG}')]),
    h('div', { style: 'width: 90px' }, [h(Badge, { id: 'one-line' }, () => '${LONG}')]),
    h(Badge, { id: 'short' }, () => 'Free'),
  ]),
}).mount('#app')
`
type Dot = { width: number; background: string; shadow: string; animation: string } | null
type Read = { dots: Record<string, Dot>; heights: Record<string, number>; line: number }

describe("Badge's still dot and wrap, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-badge'), async (page) => {
      const dots = (await page.evaluate(`Object.fromEntries(['still', 'live', 'wrapped'].map((id) => {
        const d = document.getElementById(id).querySelector('.aether-badge__live'); if (!d) return [id, null]
        const s = getComputedStyle(d)
        return [id, { width: d.getBoundingClientRect().width, background: s.backgroundColor, shadow: s.boxShadow, animation: s.animationName }]
      }))`)) as Read['dots']
      const heights = (await page.evaluate(`Object.fromEntries(['wrapped', 'one-line', 'short'].map((id) => [id, document.getElementById(id).getBoundingClientRect().height]))`)) as Read['heights']
      return { dots, heights, line: heights.short! }
    })
  }, 90_000)

  it('draws a still dot the live dot’s size and colour, with no ring and no breath', () => {
    const { still, live } = read.dots
    expect(still).not.toBeNull()
    expect(still!.width).toBeCloseTo(live!.width, 1)
    expect(still!.background).toBe(live!.background)
    expect(still!.shadow).toBe('none')
    expect(still!.animation).toBe('none')
    expect(live!.animation).not.toBe('none')
  })

  it('breaks the words of a wrapping badge in a narrow box, and keeps a plain one to one line', () => {
    expect(read.heights.wrapped).toBeGreaterThan(read.line * 1.5)
    expect(read.heights['one-line']).toBeCloseTo(read.line, 0)
  })
})
