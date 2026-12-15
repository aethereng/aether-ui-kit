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
    h(Badge, { id: 'neutral', dot: true }, () => 'Held'),
    h(Badge, { id: 'neutral-warning', dot: true, dotTone: 'warning' }, () => 'Held'),
    h(Badge, { id: 'live-warning', live: true, dotTone: 'warning' }, () => 'Held'),
    h(Badge, { id: 'bare-plain', bare: true }, () => 'Held'),
    h(Badge, { id: 'bare-warning', bare: true, dot: true, dotTone: 'warning' }, () => 'Held'),
    h(Badge, { id: 'danger-warning', tone: 'danger', dot: true, dotTone: 'warning' }, () => 'Held'),
    h('i', { id: 'probe-warning', style: 'color: var(--aether-tone-warning)' }),
    h('i', { id: 'probe-info', style: 'color: var(--aether-tone-info)' }),
  ]),
}).mount('#app')
`
type Dot = { width: number; background: string; shadow: string; animation: string } | null
type Read = { dots: Record<string, Dot>; heights: Record<string, number>; line: number; colors: Record<string, string> }
const TONED = ['neutral', 'neutral-warning', 'live-warning', 'bare-warning', 'danger-warning']

describe("Badge's still dot and wrap, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-badge'), async (page) => {
      const dots = (await page.evaluate(`Object.fromEntries(['still', 'live', 'wrapped', ...${JSON.stringify(TONED)}].map((id) => {
        const d = document.getElementById(id).querySelector('.aether-badge__live'); if (!d) return [id, null]
        const s = getComputedStyle(d)
        return [id, { width: d.getBoundingClientRect().width, background: s.backgroundColor, shadow: s.boxShadow, animation: s.animationName }]
      }))`)) as Read['dots']
      const heights = (await page.evaluate(`Object.fromEntries(['wrapped', 'one-line', 'short'].map((id) => [id, document.getElementById(id).getBoundingClientRect().height]))`)) as Read['heights']
      const colors = (await page.evaluate(`Object.fromEntries(['probe-warning', 'probe-info', 'neutral', 'neutral-warning', 'bare-plain', 'bare-warning', 'danger-warning'].map((id) => [id, getComputedStyle(document.getElementById(id)).color]))`)) as Read['colors']
      return { dots, heights, line: heights.short!, colors }
    })
  }, 90_000)

  it('draws the dot in its own tone where one is given, still or live, filled or bare, and in the info tone where not', () => {
    const { colors, dots } = read
    expect(colors['probe-warning']).not.toBe(colors['probe-info'])
    expect(dots.neutral!.background).toBe(colors['probe-info'])
    for (const id of ['neutral-warning', 'live-warning', 'bare-warning', 'danger-warning']) expect(dots[id]!.background, id).toBe(colors['probe-warning'])
  })

  it('keeps the words in the badge’s own tone beside a dot of another', () => {
    const { colors } = read
    expect(colors['neutral-warning']).toBe(colors.neutral)
    expect(colors['bare-warning']).toBe(colors['bare-plain'])
    expect(colors['danger-warning']).not.toBe(colors['probe-warning'])
  })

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
