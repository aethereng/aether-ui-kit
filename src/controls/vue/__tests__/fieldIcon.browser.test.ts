// @vitest-environment node
// The #icon slot of TextField and SearchField, mounted live in a browser: the icon inside the box before the text, 10px
// in from the edge and 8px before the text, on the box's middle, in the soft ink and hidden from a screen reader, and a
// press on it putting the focus in the input; without the slot no icon wrapper and the text where it starts without
// one. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

/** A magnifier of the caller's own: a ring and a handle on a 24 by 24 grid. */
const GLYPH = 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14zm0 2a5 5 0 1 1 0 10a5 5 0 1 1 0-10zm5.3 10.9 1.4-1.4 4.6 4.6-1.4 1.4z'

/** Each field with the slot and without it: TextField with an inline SVG, SearchField with the kit's Icon. */
const ENTRY = `
import { createApp, h } from 'vue'
import TextField from '${partPath('TextField.vue')}'
import SearchField from '${partPath('SearchField.vue')}'
import Icon from '${partPath('Icon.vue')}'
const glyph = () => h('svg', { viewBox: '0 0 24 24', fill: 'currentColor' }, [h('path', { d: '${GLYPH}' })])
createApp({
  render: () => h('div', { style: 'width: 420px; padding: 20px; display: grid; gap: 10px' }, [
    h('button', { id: 'before' }, 'before'),
    h(TextField, { id: 'tf-icon', class: 'tf-icon-box', 'aria-label': 'Name', modelValue: '' }, { icon: glyph }),
    h(TextField, { id: 'tf-plain', 'aria-label': 'Plain', modelValue: '' }),
    h(SearchField, { id: 'sf-icon', class: 'sf-icon-box', modelValue: '' }, { icon: () => h(Icon, { path: '${GLYPH}' }) }),
    h(SearchField, { id: 'sf-plain', class: 'sf-plain-box', modelValue: '' }),
  ]),
}).mount('#app')
`

/** Where an icon and the text are drawn against the box that holds them, in px from its left edge and its middle. */
type Drawn = { box: string; icon: null | { left: number; width: number; height: number; offMiddle: number; colour: string; hidden: string | null }; textAt: number }
type Read = { soft: string; drawn: Record<string, Drawn>; wrappers: number[]; focused: Record<string, string>; ax: Record<string, Ax> }

const colourOf = (expr: string) =>
  `(() => { const e = document.createElement('i'); e.style.color = ${JSON.stringify(expr)}; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`
/** The box is the element with the edge: TextField's wrapper or bare input, SearchField's input. The text starts at the
 *  input's left edge plus its own edge and padding. */
const drawn = (box: string, input: string, icon: string) => `(() => {
  const b = document.querySelector(${JSON.stringify(box)}).getBoundingClientRect(), i = document.querySelector(${JSON.stringify(input)})
  const is = getComputedStyle(i), ir = i.getBoundingClientRect(), g = document.querySelector(${JSON.stringify(icon)})
  const textAt = ir.left + parseFloat(is.borderLeftWidth) + parseFloat(is.paddingLeft) - b.left
  if (!g) return { box: document.querySelector(${JSON.stringify(box)}).tagName, icon: null, textAt }
  const r = g.getBoundingClientRect()
  return { box: document.querySelector(${JSON.stringify(box)}).tagName, textAt, icon: { left: r.left - b.left, width: r.width, height: r.height,
    offMiddle: (r.top + r.bottom) / 2 - (b.top + b.bottom) / 2, colour: getComputedStyle(g).color, hidden: g.getAttribute('aria-hidden') } }
})()`

describe('the #icon slot of TextField and SearchField, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-textfield'), async (page) => {
      const soft = (await page.evaluate(colourOf('var(--aether-ink-soft)'))) as string
      const d: Record<string, Drawn> = {}
      d.textField = (await page.evaluate(drawn('.tf-icon-box', '#tf-icon', '.tf-icon-box .aether-textfield__icon'))) as Drawn
      // the plain TextField is its bare input, so nothing can sit inside it; the count below says no wrapper is drawn
      d.textFieldPlain = (await page.evaluate(drawn('#tf-plain', '#tf-plain', '#tf-plain .aether-textfield__icon'))) as Drawn
      const wrappers = (await page.evaluate(`[document.querySelectorAll('.aether-textfield__icon').length, document.querySelectorAll('.aether-search__icon').length]`)) as number[]
      d.searchField = (await page.evaluate(drawn('#sf-icon', '#sf-icon', '.sf-icon-box .aether-search__icon'))) as Drawn
      d.searchFieldPlain = (await page.evaluate(drawn('#sf-plain', '#sf-plain', '.sf-plain-box .aether-search__icon'))) as Drawn
      const focused: Record<string, string> = {}
      for (const [name, icon] of [['textField', '.tf-icon-box .aether-textfield__icon'], ['searchField', '.sf-icon-box .aether-search__icon']]) {
        await page.evaluate(`document.getElementById('before').focus()`)
        await page.clickOn(icon)
        focused[name] = (await page.evaluate(`document.activeElement?.id ?? ''`)) as string
      }
      const ax: Record<string, Ax> = {}
      for (const id of ['tf-icon', 'sf-icon']) ax[id] = await page.ax(`#${id}`)
      return { soft, drawn: d, wrappers, focused, ax }
    })
  }, 90_000)

  it('draws the icon inside the box 10px in from the edge and 8px before the text, at the icon size, on the box’s middle', () => {
    for (const name of ['textField', 'searchField']) {
      const { icon, textAt } = read.drawn[name]
      expect(icon, name).not.toBeNull()
      expect([icon!.left, icon!.width, icon!.height], `${name}: 1px edge and 10px inset, 16px square`).toEqual([11, 16, 16])
      expect(textAt - (icon!.left + icon!.width), `${name}: the gap before the text`).toBe(8)
      expect(Math.abs(icon!.offMiddle), `${name}: on the box’s middle`).toBeLessThanOrEqual(0.5)
    }
  })

  it('draws the icon in the soft ink, hidden from a screen reader, and leaves the input its own name', () => {
    expect(read.drawn.textField.icon?.colour).toBe(read.soft)
    expect(read.drawn.searchField.icon?.colour).toBe(read.soft)
    expect([read.drawn.textField.icon?.hidden, read.drawn.searchField.icon?.hidden]).toEqual(['true', 'true'])
    expect([read.ax['tf-icon']?.role?.value, read.ax['tf-icon']?.name?.value]).toEqual(['textbox', 'Name'])
    expect([read.ax['sf-icon']?.role?.value, read.ax['sf-icon']?.name?.value]).toEqual(['searchbox', 'Search…'])
  })

  it('puts the focus in the input on a press on the icon', () => {
    expect(read.focused).toEqual({ textField: 'tf-icon', searchField: 'sf-icon' })
  })

  it('without the slot draws no icon wrapper and starts the text where it starts without one', () => {
    expect(read.wrappers, 'one icon wrapper per part: the slotted field’s alone').toEqual([1, 1])
    expect(read.drawn.textFieldPlain, 'TextField: the bare input is the box, its text 1px edge and 9px in').toEqual({ box: 'INPUT', icon: null, textAt: 10 })
    expect(read.drawn.searchFieldPlain, 'SearchField: its text 1px edge and 11px in').toEqual({ box: 'INPUT', icon: null, textAt: 12 })
  })
})
