// @vitest-environment node
// Player's live mark, mounted in a browser: where it stands in the playing bar, the face of its words and the dot it draws,
// beside a bar without it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** A page whose face is a serif, so the page's face, the kit's mono and the browser's default are three different faces;
 *  a live bar, a stepped live bar and a bar without the mark. */
const ENTRY = `
import { createApp, h } from 'vue'
import Player from '${partPath('Player.vue')}'
const bar = { current: 2, duration: 6, playing: true }
createApp({
  render: () => h('div', { id: 'ground', style: 'padding: 20px; width: 600px; display: flex; flex-direction: column; gap: 20px; font-family: Georgia, serif' }, [
    h('div', { id: 'live' }, h(Player, { ...bar, live: true })),
    h('div', { id: 'stepped' }, h(Player, { current: 3, duration: 10, playing: true, stepped: true, live: true, labels: { live: 'En directo' } })),
    h('div', { id: 'plain' }, h(Player, bar)),
  ]),
}).mount('#app')
`

type Box = { left: number; right: number; top: number; bottom: number }
type Bar = { bar: Box; border: number; mark: Box | null; first: Box; firstClass: string; markFace: string | null; timeFace: string; text: string | null; dot: { width: number; color: string } | null }
type Read = { bars: Record<'live' | 'stepped' | 'plain', Bar>; page: string; mono: string; info: string }

describe('Player live, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'at-live'), async (page) => {
      return (await page.evaluate(`(() => {
        const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
        const tone = (v) => { const p = document.createElement('i'); p.style.color = 'var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c }
        const face = (v) => { const p = document.createElement('i'); p.style.fontFamily = 'var(' + v + ')'; document.body.appendChild(p); const f = getComputedStyle(p).fontFamily; p.remove(); return f }
        const bars = {}
        for (const id of ['live', 'stepped', 'plain']) {
          const bar = document.querySelector('#' + id + ' .aether-player'), mark = bar.querySelector('.at-live'), first = bar.querySelector('button')
          const dot = mark?.querySelector('.aether-badge__live')
          bars[id] = { bar: box(bar), border: parseFloat(getComputedStyle(bar).borderLeftWidth), mark: mark && box(mark), first: box(first), firstClass: first.className,
            markFace: mark && getComputedStyle(mark).fontFamily, timeFace: getComputedStyle(bar.querySelector('.at-time')).fontFamily, text: mark && mark.textContent,
            dot: dot && { width: dot.getBoundingClientRect().width, color: getComputedStyle(dot).backgroundColor } }
        }
        return { bars, page: getComputedStyle(document.getElementById('ground')).fontFamily, mono: face('--aether-font-mono'), info: tone('--aether-tone-info') }
      })()`)) as Read
    })
  }, 90_000)

  it('stands 16px inside the bar’s edge and 10px before its first button, level with it', () => {
    for (const id of ['live', 'stepped'] as const) {
      const { bar, border, mark, first } = read.bars[id]
      expect(mark, `${id}: a mark`).not.toBeNull()
      expect(mark!.left - bar.left - border, `${id}: from the bar's edge`).toBeCloseTo(16, 1)
      expect(first.left - mark!.right, `${id}: to the first button`).toBeCloseTo(10, 1)
      expect((mark!.top + mark!.bottom) / 2, `${id}: level with the first button`).toBeCloseTo((first.top + first.bottom) / 2, 0)
    }
    expect([read.bars.live.firstClass, read.bars.stepped.firstClass]).toEqual(['at-btn at-play', 'at-btn at-prev'])
  })

  it('sets its words in the page’s face, the time read-out staying mono', () => {
    // the precondition: three different faces, so a mark in mono or in the browser's default cannot pass
    expect(new Set([read.page, read.mono, 'serif']).size).toBe(3)
    expect([read.bars.live.markFace, read.bars.stepped.markFace]).toEqual([read.page, read.page])
    for (const id of ['live', 'stepped', 'plain'] as const) expect(read.bars[id].timeFace, id).toBe(read.mono)
  })

  it('draws the pulsing dot in the info tone and the word, the caller’s where it gives one', () => {
    expect([read.bars.live.text, read.bars.stepped.text]).toEqual(['Live', 'En directo'])
    for (const id of ['live', 'stepped'] as const) expect(read.bars[id].dot, id).toEqual({ width: 6, color: read.info })
  })

  it('leaves a bar without it as it was: no mark, the play button 8px inside the edge', () => {
    const { bar, border, mark, first } = read.bars.plain
    expect(mark).toBeNull()
    expect(first.left - bar.left - border).toBeCloseTo(8, 1)
  })
})
