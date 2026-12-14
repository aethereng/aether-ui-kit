// @vitest-environment node
// Menu toggle items, mounted live in a browser: an item with `checked` is a menuitemcheckbox that says its state, draws a
// check in the selected ink while on and keeps the check's column while off, and a pick reports it for the caller to flip.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h, reactive } from 'vue'
import Menu from '${partPath('Menu.vue')}'
const on = reactive({ grid: true, dark: false })
window.picked = []
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Menu, { label: 'View', items: [
      { id: 'grid', label: 'Grid', checked: on.grid },
      { id: 'dark', label: 'Dark theme', checked: on.dark },
      { id: 'fit', label: 'Fit view' },
    ], onSelect: (id) => { window.picked.push(id); if (id in on) on[id] = !on[id] } }),
  ]),
}).mount('#app')
`
type Look = { checks: string[]; columns: number[]; labelsLeft: number[]; colour: string; selected: string; ariaChecked: (string | null)[] }
type Read = { ax: Ax[]; look: Look; afterPick: { open: boolean; picked: string[]; focused: string }; axAfter: Ax }

const LOOK = `(() => { const els = ['grid', 'dark', 'fit'].map((id) => document.querySelector('[data-mid="' + id + '"]'))
  const p = document.createElement('i'); p.style.color = 'var(--aether-selected)'; document.body.appendChild(p); const selected = getComputedStyle(p).color; p.remove()
  const words = (e) => [...e.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
  return { checks: els.map((e) => (e.querySelector('.aether-menu__check svg') ? 'check' : e.querySelector('.aether-menu__check') ? 'column' : 'none')),
    columns: els.map((e) => Math.round(e.querySelector('.aether-menu__check')?.getBoundingClientRect().width ?? 0)),
    labelsLeft: els.map((e) => { const w = words(e); const r = document.createRange(); r.selectNodeContents(w); return Math.round(r.getBoundingClientRect().left) }),
    colour: getComputedStyle(els[0].querySelector('.aether-menu__check')).color, selected,
    ariaChecked: els.map((e) => e.getAttribute('aria-checked')) } })()`

describe('Menu toggle items, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__check'), async (page) => {
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await page.key('ArrowDown')
      const ax = [await page.ax('[data-mid="grid"]'), await page.ax('[data-mid="dark"]'), await page.ax('[data-mid="fit"]')]
      const look = (await page.evaluate(LOOK)) as Look
      await page.key('ArrowDown')
      await page.key('Enter')
      const afterPick = (await page.evaluate(`({ open: document.querySelector('[role="menu"]').matches(':popover-open'), picked: [...window.picked],
        focused: document.activeElement.className })`)) as Read['afterPick']
      await page.key('ArrowDown')
      const axAfter = await page.ax('[data-mid="dark"]')
      return { ax, look, afterPick, axAfter }
    })
  }, 90_000)

  it('says a toggle as a menuitemcheckbox with its state, and a plain item as a menuitem', () => {
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value, axProp(a, 'checked') ?? null])).toEqual([
      ['menuitemcheckbox', 'Grid', 'true'],
      ['menuitemcheckbox', 'Dark theme', 'false'],
      ['menuitem', 'Fit view', null],
    ])
    expect(read.look.ariaChecked).toEqual(['true', 'false', null])
  })

  it('draws a check in the selected ink while on, and keeps its column while off', () => {
    expect(read.look.checks).toEqual(['check', 'column', 'none'])
    expect(read.look.columns.slice(0, 2)).toEqual([16, 16])
    expect(read.look.colour).toBe(read.look.selected)
    expect(read.look.labelsLeft[0]).toBe(read.look.labelsLeft[1])
  })

  it('reports a pick, closes, and draws the state the caller sets', () => {
    expect(read.afterPick).toEqual({ open: false, picked: ['dark'], focused: 'aether-menu__trigger' })
    expect(axProp(read.axAfter, 'checked')).toBe('true')
  })
})
