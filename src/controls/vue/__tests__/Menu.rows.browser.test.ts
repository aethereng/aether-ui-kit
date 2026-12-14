// @vitest-environment node
// Menu text rows, mounted live in a browser: a caption and two notes are drawn as words with no tab stop and no item role,
// the arrows and typeahead pass over them, a press on one picks nothing and leaves the menu open, and a screen reader is
// given their words. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ITEMS = [
  { id: 'head', label: 'Help', text: 'heading' },
  { id: 'docs', label: 'Docs' },
  { id: 'later', label: 'Later', disabled: true },
  { id: 'theme', label: 'Theme' },
  { id: 'sep', label: '', separator: true },
  { id: 'method', label: 'Linear static, small displacements', text: 'note' },
  { id: 'build', label: 'Build 1.2.0', text: 'note' },
]
const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
window.picked = []
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Menu, { label: 'More', items: ${JSON.stringify(ITEMS)}, onSelect: (id) => window.picked.push(id) }),
  ]),
}).mount('#app')
`
type Row = { cls: string; role: string | null; tabindex: string | null; text: string }
type Look = { noteColour: string; noteSize: number; lineSize: number; soft: string; headSize: number; headWeight: string; headCase: string; headColour: string; noteCursor: string }
type Read = { rows: Row[]; steps: [string, string][]; ax: string[]; look: Look; afterPress: { open: boolean; picked: string[] } }

const FOCUSED = `document.activeElement?.dataset?.mid ?? document.activeElement?.className ?? ''`

describe('Menu text rows, mounted in a browser', () => {
  let read: Read
  let corners: { surface: string; item: string; want: string[] }
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__note'), async (page) => {
      const steps: [string, string][] = []
      const run = async (keys: string[]) => {
        for (const k of keys) {
          await page.key(k)
          steps.push([k, (await page.evaluate(FOCUSED)) as string])
        }
      }
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await run(['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'l', 'ArrowDown', 'Home', 'b', 'ArrowDown'])
      const rows = (await page.evaluate(`[...document.querySelectorAll('.aether-menu__note, .aether-menu__heading')].map((e) => ({
        cls: e.className, role: e.getAttribute('role'), tabindex: e.getAttribute('tabindex'), text: e.textContent.trim() }))`)) as Row[]
      const ax = await page.axTexts('[role="menu"]')
      const look = (await page.evaluate(`(() => { const n = document.querySelector('.aether-menu__note'), hd = document.querySelector('.aether-menu__heading')
        const p = document.createElement('i'); p.style.color = 'var(--aether-ink-soft)'; p.style.fontSize = 'calc(var(--aether-field-font-size) - 1.5px)'
        document.body.appendChild(p); const soft = getComputedStyle(p).color, lineSize = parseFloat(getComputedStyle(p).fontSize); p.remove()
        const n_ = getComputedStyle(n), h_ = getComputedStyle(hd)
        return { noteColour: n_.color, noteSize: parseFloat(n_.fontSize), lineSize, soft, headSize: parseFloat(h_.fontSize), headWeight: h_.fontWeight,
          headCase: h_.textTransform, headColour: h_.color, noteCursor: n_.cursor } })()`)) as Look
      corners = (await page.evaluate(`(() => { const p = document.createElement('i'); document.body.appendChild(p)
        const of = (v) => { p.style.borderRadius = v; return getComputedStyle(p).borderTopLeftRadius }
        const want = [of('var(--aether-radius-surface)'), of('var(--aether-radius)')]; p.remove()
        return { surface: getComputedStyle(document.querySelector('[role="menu"]')).borderTopLeftRadius,
          item: getComputedStyle(document.querySelector('.aether-menu__item')).borderTopLeftRadius, want } })()`)) as typeof corners
      await page.clickOn('.aether-menu__note')
      const afterPress = (await page.evaluate(`({ open: document.querySelector('[role="menu"]').matches(':popover-open'), picked: [...window.picked] })`)) as Read['afterPress']
      return { rows, steps, ax, look, afterPress }
    })
  }, 90_000)

  it('draws each text row as words with no tab stop and no item role', () => {
    expect(read.rows).toEqual([
      { cls: 'aether-menu__heading', role: 'none', tabindex: null, text: 'Help' },
      { cls: 'aether-menu__note', role: 'none', tabindex: null, text: 'Linear static, small displacements' },
      { cls: 'aether-menu__note', role: 'none', tabindex: null, text: 'Build 1.2.0' },
    ])
  })

  it('opens past the caption, and the arrows and the wrap pass over the text rows', () => {
    expect(read.steps.slice(0, 5)).toEqual([
      ['ArrowDown', 'docs'],
      ['ArrowDown', 'theme'],
      ['ArrowDown', 'docs'],
      ['ArrowUp', 'theme'],
      ['Home', 'docs'],
    ])
  })

  it('takes no cursor to a text row or a disabled item by typeahead, so the next arrow moves on from where focus is', () => {
    // "l" starts the disabled Later and the method note; "b" starts the build note. Neither moves the cursor.
    expect(read.steps.slice(5)).toEqual([
      ['l', 'docs'],
      ['ArrowDown', 'theme'],
      ['Home', 'docs'],
      ['b', 'docs'],
      ['ArrowDown', 'theme'],
    ])
  })

  it('gives a screen reader the words of every text row, in their place among the items', () => {
    // The caption's words reach it as drawn, in capitals.
    expect(read.ax.map((t) => t.toLowerCase())).toEqual(['help', 'docs', 'later', 'theme', 'linear static, small displacements', 'build 1.2.0'])
  })

  it('draws a note in the soft ink at the second line size, and a heading as a caption in capitals', () => {
    expect([read.look.noteColour, read.look.noteSize]).toEqual([read.look.soft, read.look.lineSize])
    expect([read.look.headSize, read.look.headWeight, read.look.headCase, read.look.headColour]).toEqual([11, '600', 'uppercase', read.look.soft])
    expect(read.look.noteCursor).toBe('default')
  })

  it('draws the surface at the surface corner and its items at the control corner', () => {
    expect([corners.surface, corners.item]).toEqual(corners.want)
  })

  it('picks nothing and leaves the menu open when a text row is pressed', () => {
    expect(read.afterPress).toEqual({ open: true, picked: [] })
  })
})
