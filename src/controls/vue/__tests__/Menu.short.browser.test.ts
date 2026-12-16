// @vitest-environment node
// A tall Menu whose trigger is in the middle of a window so short that the room on each side of the trigger is under a
// third of the window, mounted live in a browser. Neither side has the room a filling fallback asks for, and the surface
// stays inside the window, over its trigger, and scrolls; End brings its last item into view. See browserPage.ts for
// why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
const items = Array.from({ length: 30 }, (_, i) => ({ id: 'i' + i, label: 'Item ' + i }))
createApp({
  render: () => h('div', { style: 'position: absolute; top: 50%; left: 20px; transform: translateY(-50%)' }, [h(Menu, { label: 'mid', items })]),
}).mount('#app')
`
/** The page's height: under three times the trigger's height and the surface's margins, so neither side has a third. */
const VIEWPORT_HEIGHT = 80
/** The surface's margin, which each side's room is taken less. */
const MARGIN = 4
type Box = { top: number; bottom: number }
type Open = { inner: number; trigger: Box; surface: Box; scrolls: boolean; focusedBox: Box | null }

const READ = `(() => { const t = document.querySelector('.aether-menu__trigger'), s = document.getElementById(t.getAttribute('aria-controls')), f = document.activeElement
  const box = (e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) } }
  return { inner: innerHeight, trigger: box(t), surface: box(s), scrolls: s.scrollHeight > s.clientHeight, focusedBox: s.contains(f) ? box(f) : null } })()`

describe('a tall Menu in the middle of a very short window, mounted in a browser', () => {
  let open: Open
  let end: Open
  beforeAll(async () => {
    ;[open, end] = await withPage(await bundle(ENTRY, 'aether-menu'), async (page) => {
      await page.viewport(900, VIEWPORT_HEIGHT)
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await page.key('Enter')
      const o = (await page.evaluate(READ)) as Open
      await page.key('End')
      return [o, (await page.evaluate(READ)) as Open] as const
    })
  }, 90_000)

  it('has under a third of the window on each side of the trigger, less the surface margin', () => {
    expect(open.trigger.top - MARGIN).toBeLessThan(open.inner / 3)
    expect(open.inner - open.trigger.bottom - MARGIN).toBeLessThan(open.inner / 3)
  })

  it('keeps the surface inside the window, and scrolls it', () => {
    expect(open.surface.top).toBeGreaterThanOrEqual(0)
    expect(open.surface.bottom).toBeLessThanOrEqual(open.inner)
    expect(open.scrolls).toBe(true)
  })

  it('brings the last item into view on End, inside the window', () => {
    expect(end.focusedBox!.top).toBeGreaterThanOrEqual(0)
    expect(end.focusedBox!.bottom).toBeLessThanOrEqual(end.inner)
  })
})
