// @vitest-environment node
// ProgressOverlay over one pane, mounted live in a browser: with cover="container" it covers its nearest positioned
// ancestor (a pane beside a side column) and centres its card there, no wider than the pane leaves room for; the page
// form, the default, still covers the window. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import ProgressOverlay from '${partPath('ProgressOverlay.vue')}'
createApp({
  render: () => h('div', { style: 'display: flex; height: 100vh' }, [
    h('aside', { style: 'width: 300px; flex: none' }, 'Side'),
    h('main', { id: 'pane', style: 'position: relative; flex: 1; margin: 40px; height: 400px' }, [
      h(ProgressOverlay, { id: 'in-pane', open: true, label: 'Building the 3D view', progress: 0.4, timeLeft: 'about 2 min left', cover: 'container' }),
    ]),
    h(ProgressOverlay, { id: 'on-page', open: false, label: 'Saving' }),
  ]),
}).mount('#app')
`
type Box = { left: number; top: number; right: number; bottom: number }
type Read = { win: Box; pane: Box; inPane: Box; card: Box; page: Box; position: string[] }

const BOX = `(sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom } }`

describe('ProgressOverlay over one pane, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-progress-overlay'),
      async (page) => {
        const box = (sel: string) => page.evaluate(`(${BOX})(${JSON.stringify(sel)})`) as Promise<Box>
        return {
          win: (await page.evaluate(`({ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight })`)) as Box,
          pane: await box('#pane'),
          inPane: await box('#in-pane'),
          card: await box('#in-pane .aether-progress-overlay__card'),
          page: await box('#on-page'),
          position: (await page.evaluate(`['#in-pane', '#on-page'].map((s) => getComputedStyle(document.querySelector(s)).position)`)) as string[],
        }
      },
      { width: 1000, height: 600 },
    )
  }, 90_000)

  it('covers its pane, and nothing of the page beside it', () => {
    expect(read.position[0]).toBe('absolute')
    expect(read.inPane).toEqual(read.pane)
  })

  it('centres its card in the pane, within the pane', () => {
    const mid = (b: Box) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2]
    const [cx, cy] = mid(read.card)
    const [px, py] = mid(read.pane)
    expect(Math.abs(cx! - px!)).toBeLessThan(1)
    expect(Math.abs(cy! - py!)).toBeLessThan(1)
    expect(read.card.left).toBeGreaterThanOrEqual(read.pane.left)
    expect(read.card.right).toBeLessThanOrEqual(read.pane.right)
  })

  it('covers the window in the page form, the default', () => {
    expect(read.position[1]).toBe('fixed')
    expect(read.page).toEqual(read.win)
  })
})
