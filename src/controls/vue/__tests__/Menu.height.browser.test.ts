// @vitest-environment node
// Menus mounted live in a browser window shorter than their items: a tall menu whose trigger is at the top of the
// window and one whose trigger is at the bottom, and a short menu at the bottom. A tall surface stays inside the window
// on the side with room and scrolls, End and Home bring its last and first items into view, and a short surface keeps
// its whole height beside its trigger. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
const tall = Array.from({ length: 30 }, (_, i) => ({ id: 'i' + i, label: 'Item ' + i }))
const short = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }]
const at = (style, label, items) => h('div', { style: 'position: absolute; ' + style }, [h(Menu, { label, items })])
createApp({
  render: () => h('div', [
    at('top: 8px; left: 20px', 'top', tall),
    at('bottom: 8px; left: 300px', 'bottom', tall),
    at('bottom: 8px; left: 600px', 'short', short),
  ]),
}).mount('#app')
`
/** The window's height; the page's own height, inside the window, is what the menus are measured against. */
const WINDOW_HEIGHT = 400
type Box = { top: number; bottom: number }
type Open = { inner: number; trigger: Box; surface: Box; scrolls: boolean; focused: string; focusedBox: Box | null }

const READ = (label: string) => `(() => { const t = [...document.querySelectorAll('.aether-menu__trigger')].find((b) => b.textContent.trim() === '${label}')
  const s = document.getElementById(t.getAttribute('aria-controls')), f = document.activeElement
  const box = (e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) } }
  return { inner: innerHeight, trigger: box(t), surface: box(s), scrolls: s.scrollHeight > s.clientHeight, focused: f.dataset.mid || '', focusedBox: s.contains(f) ? box(f) : null } })()`
const OPEN = (label: string) => `[...document.querySelectorAll('.aether-menu__trigger')].find((b) => b.textContent.trim() === '${label}').focus()`

describe('a Menu in a window shorter than its items, mounted in a browser', () => {
  let reads: Record<string, Open>
  beforeAll(async () => {
    reads = await withPage(
      await bundle(ENTRY, 'aether-menu'),
      async (page) => {
        const out: Record<string, Open> = {}
        for (const label of ['top', 'bottom', 'short']) {
          await page.evaluate(OPEN(label))
          await page.key('Enter')
          out[`${label}: open`] = (await page.evaluate(READ(label))) as Open
          await page.key('End')
          out[`${label}: End`] = (await page.evaluate(READ(label))) as Open
          await page.key('Home')
          out[`${label}: Home`] = (await page.evaluate(READ(label))) as Open
          await page.key('Escape')
        }
        return out
      },
      { width: 900, height: WINDOW_HEIGHT },
    )
  }, 90_000)

  it('keeps a tall menu under a trigger at the top inside the window, below the trigger, and scrolls it', () => {
    const o = reads['top: open']!
    expect(o.surface.top).toBeGreaterThanOrEqual(o.trigger.bottom)
    expect(o.surface.bottom).toBeLessThanOrEqual(o.inner)
    expect(o.scrolls).toBe(true)
  })

  it('opens a tall menu over a trigger at the bottom, inside the window, and scrolls it', () => {
    const o = reads['bottom: open']!
    expect(o.surface.bottom).toBeLessThanOrEqual(o.trigger.top)
    expect(o.surface.top).toBeGreaterThanOrEqual(0)
    expect(o.scrolls).toBe(true)
  })

  it('brings the last item into view on End and the first on Home, inside the surface and the window', () => {
    for (const label of ['top', 'bottom']) {
      const end = reads[`${label}: End`]!
      const home = reads[`${label}: Home`]!
      expect([end.focused, home.focused], label).toEqual(['i29', 'i0'])
      for (const o of [end, home]) {
        expect(o.focusedBox!.top, label).toBeGreaterThanOrEqual(o.surface.top)
        expect(o.focusedBox!.bottom, label).toBeLessThanOrEqual(o.surface.bottom)
        expect(o.focusedBox!.bottom, label).toBeLessThanOrEqual(o.inner)
      }
    }
  })

  it('draws a short menu whole over a trigger at the bottom, with nothing to scroll', () => {
    const o = reads['short: open']!
    expect(o.surface.bottom).toBeLessThanOrEqual(o.trigger.top)
    expect(o.scrolls).toBe(false)
    expect(o.focused).toBe('a')
  })
})
