// @vitest-environment node
// Menu copy items, mounted live in a browser with the clipboard stubbed in the page: a pick puts the item's words on the
// clipboard and reports `select`, the item says "Copied" with a check or "Not copied" with a cross for 1.5 s with the
// menu open, a status region says the same, a second pick starts the time again, and the menu then closes with focus on
// the trigger. An item without `copy` closes at once. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
window.picked = []
window.written = []
window.refuse = false
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (words) => {
  if (window.refuse) throw new Error('refused')
  window.written.push(words)
} } })
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Menu, { label: 'Share', items: [
      { id: 'link', label: 'Copy link', copy: 'https://example.test/model/7' },
      { id: 'rename', label: 'Rename' },
    ], onSelect: (id) => window.picked.push(id) }),
  ]),
}).mount('#app')
`
type State = { open: boolean; focused: string; text: string; icon: string; iconColour: string; status: string; picked: string[]; written: string[] }
type Read = { copied: State; name: string; tones: { cool: string; danger: string }; closed: State; refused: State; restarted: State; afterRestart: State; plain: State }

const STATE = `(() => { const e = document.querySelector('[data-mid="link"]'), ic = e.querySelector('.aether-menu__check')
  return { open: document.querySelector('[role="menu"]').matches(':popover-open'),
    focused: document.activeElement?.dataset?.mid ?? document.activeElement?.className ?? '',
    text: e.textContent.trim(), icon: ic ? ic.className : 'none', iconColour: ic ? getComputedStyle(ic).color : '',
    status: document.querySelector('[role="status"]').textContent, picked: [...window.picked], written: [...window.written] } })()`
const TONES = `(() => { const p = document.createElement('i'); document.body.appendChild(p)
  const of = (v) => { p.style.color = v; return getComputedStyle(p).color }
  const t = { cool: of('var(--aether-cool)'), danger: of('var(--aether-tone-danger)') }; p.remove(); return t })()`
const wait = (ms: number) => `new Promise((r) => setTimeout(r, ${ms}))`

describe('Menu copy items, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__status'), async (page) => {
      const state = async () => (await page.evaluate(STATE)) as State
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await page.key('ArrowDown')
      await page.key('Enter')
      const copied = await state()
      const name = (await page.ax('[data-mid="link"]'))?.name?.value ?? ''
      const tones = (await page.evaluate(TONES)) as Read['tones']
      await page.evaluate(wait(1700))
      const closed = await state()

      await page.evaluate(`window.refuse = true`)
      await page.key('ArrowDown')
      await page.key('Enter')
      const refused = await state()
      // A second pick 1 s in starts the 1.5 s again: 0.8 s after it the menu is still open, and 0.9 s later it is not.
      await page.evaluate(wait(1000))
      await page.key('Enter')
      await page.evaluate(wait(800))
      const restarted = await state()
      await page.evaluate(wait(900))
      const afterRestart = await state()

      await page.key('ArrowDown')
      await page.key('ArrowDown')
      await page.key('Enter')
      const plain = await state()
      return { copied, name, tones, closed, refused, restarted, afterRestart, plain }
    })
  }, 90_000)

  it('puts the words on the clipboard, reports the pick, and says "Copied" with a check while the menu stays open', () => {
    expect(read.copied).toEqual({
      open: true, focused: 'link', text: 'Copied', icon: 'aether-menu__check aether-menu__check--copied',
      iconColour: read.tones.cool, status: 'Copied', picked: ['link'], written: ['https://example.test/model/7'],
    })
    expect(read.name).toBe('Copied')
  })

  it('closes after the time, with focus on the trigger and the label back', () => {
    expect(read.closed).toMatchObject({ open: false, focused: 'aether-menu__trigger', text: 'Copy link', icon: 'none', status: '' })
  })

  it('says "Not copied" with a cross where the write is refused, the menu open', () => {
    expect(read.refused).toMatchObject({
      open: true, focused: 'link', text: 'Not copied', icon: 'aether-menu__check aether-menu__check--refused',
      iconColour: read.tones.danger, status: 'Not copied', picked: ['link', 'link'],
    })
  })

  it('starts the time again on a second pick, then closes', () => {
    expect(read.restarted).toMatchObject({ open: true, text: 'Not copied', picked: ['link', 'link', 'link'] })
    expect(read.afterRestart).toMatchObject({ open: false, focused: 'aether-menu__trigger', text: 'Copy link', status: '' })
  })

  it('closes at once on a pick of an item without copy, writing nothing', () => {
    expect(read.plain).toMatchObject({
      open: false, focused: 'aether-menu__trigger', text: 'Copy link', status: '', picked: ['link', 'link', 'link', 'rename'],
      written: ['https://example.test/model/7'],
    })
  })
})
