// @vitest-environment node
// Menu hints, mounted live in a browser: a disabled item with a hint draws the reason under its label in the second
// line's look, is landed on by the arrows and typeahead and read with the reason as its description, and is never
// picked; a disabled item without one is skipped as before, and an enabled item draws no hint. See browserPage.ts for
// why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ITEMS = [
  { id: 'draft', label: 'Save draft', hint: 'Nothing to explain' },
  { id: 'publish', label: 'Publish', disabled: true, hint: 'Add a title first' },
  { id: 'archive', label: 'Archive', disabled: true },
  { id: 'move', label: 'Move', line: 'To another folder', disabled: true, hint: 'Locked by the owner' },
  { id: 'share', label: 'Share' },
]
const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
window.picked = []
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Menu, { label: 'File', items: ${JSON.stringify(ITEMS)}, onSelect: (id) => window.picked.push(id) }),
  ]),
}).mount('#app')
`
type Described = Ax & { description?: { value: string } }
type El = { id: string; disabled: boolean; ariaDisabled: string | null; lines: string[] }
type Look = { colour: string; size: number; soft: string; lineSize: number; order: string[] }
type Read = { els: El[]; steps: [string, string][]; ax: Described[]; look: Look; afterPick: { open: boolean; picked: string[] } }

const FOCUSED = `document.activeElement?.dataset?.mid ?? document.activeElement?.className ?? ''`
const ELS = `${JSON.stringify(ITEMS.map((i) => i.id))}.map((id) => { const e = document.querySelector('[data-mid="' + id + '"]')
  return { id, disabled: e.disabled, ariaDisabled: e.getAttribute('aria-disabled'),
    lines: [...e.querySelectorAll('.aether-menu__line, .aether-menu__hint')].map((l) => l.className + ': ' + l.textContent) } })`
const LOOK = `(() => { const h = document.querySelector('[data-mid="publish"] .aether-menu__hint')
  const p = document.createElement('i'); p.style.color = 'var(--aether-ink-soft)'; p.style.fontSize = 'calc(var(--aether-field-font-size) - 1.5px)'
  document.body.appendChild(p); const soft = getComputedStyle(p).color, lineSize = parseFloat(getComputedStyle(p).fontSize); p.remove()
  const at = (s) => document.querySelector('[data-mid="move"] ' + s).getBoundingClientRect().top
  const order = ['.aether-menu__label', '.aether-menu__line', '.aether-menu__hint'].sort((a, b) => at(a) - at(b))
  return { colour: getComputedStyle(h).color, size: parseFloat(getComputedStyle(h).fontSize), soft, lineSize, order } })()`

describe('Menu hints, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__hint'), async (page) => {
      const steps: [string, string][] = []
      const run = async (keys: string[]) => {
        for (const k of keys) {
          await page.key(k)
          steps.push([k, (await page.evaluate(FOCUSED)) as string])
        }
      }
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await run(['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'p'])
      // Past the typeahead's pause, so the next letter starts a search of its own.
      await page.evaluate(`new Promise((r) => setTimeout(r, 700))`)
      await run(['a', 'Enter', ' '])
      const els = (await page.evaluate(ELS)) as El[]
      const ax = [] as Described[]
      for (const id of ['draft', 'publish', 'archive', 'move']) ax.push((await page.ax(`[data-mid="${id}"]`)) as Described)
      const look = (await page.evaluate(LOOK)) as Look
      await page.clickOn('[data-mid="publish"]')
      const afterPick = (await page.evaluate(`({ open: document.querySelector('[role="menu"]').matches(':popover-open'), picked: [...window.picked] })`)) as Read['afterPick']
      return { els, steps, ax, look, afterPick }
    })
  }, 90_000)

  it('renders a disabled item with a hint with aria-disabled, and one without with the native attribute', () => {
    expect(read.els.map((e) => [e.id, e.disabled, e.ariaDisabled])).toEqual([
      ['draft', false, null],
      ['publish', false, 'true'],
      ['archive', true, null],
      ['move', false, 'true'],
      ['share', false, null],
    ])
  })

  it('draws the hint under the label, after the second line, and draws none on an enabled item', () => {
    expect(read.els.map((e) => e.lines)).toEqual([
      [],
      ['aether-menu__hint: Add a title first'],
      [],
      ['aether-menu__line: To another folder', 'aether-menu__hint: Locked by the owner'],
      [],
    ])
    expect(read.look.order).toEqual(['.aether-menu__label', '.aether-menu__line', '.aether-menu__hint'])
  })

  it('draws the hint in the soft ink at the second line size', () => {
    expect([read.look.colour, read.look.size]).toEqual([read.look.soft, read.look.lineSize])
  })

  it('lands the arrows and typeahead on a disabled item with a hint, and skips one without', () => {
    expect(read.steps.slice(0, 8)).toEqual([
      ['ArrowDown', 'draft'],
      ['ArrowDown', 'publish'],
      ['ArrowDown', 'move'],
      ['ArrowDown', 'share'],
      ['ArrowUp', 'move'],
      ['Home', 'draft'],
      ['p', 'publish'],
      // "a" starts only Archive, disabled with no hint: the cursor stays.
      ['a', 'publish'],
    ])
  })

  it('reads a hint as the item description, after its second line, and an unhinted item as before', () => {
    expect(read.ax.map((a) => [a?.name?.value, a?.description?.value ?? '', axProp(a, 'disabled') ?? false])).toEqual([
      ['Save draft', '', false],
      ['Publish', 'Add a title first', true],
      ['Archive', '', true],
      ['Move', 'To another folder Locked by the owner', true],
    ])
  })

  it('never picks a disabled item with a hint, by Enter, Space or a press, and leaves the menu open', () => {
    expect(read.steps.slice(8)).toEqual([
      ['Enter', 'publish'],
      [' ', 'publish'],
    ])
    expect(read.afterPick).toEqual({ open: true, picked: [] })
  })
})
