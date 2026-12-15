// @vitest-environment node
// The read-only look of TextField and NumberField, mounted live in a browser beside their editable twins and measured in
// the kit's palette and in the gallery's light and dark themes: full ink, an edge that reads at 3:1 or more and stronger
// than an editable field's, an arrow for the pointer and no caret, and the focus edge still drawn. See browserPage.ts.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/* The gallery's two themes, read from its own stylesheet, set on the root as its theme blocks set them. */
const GALLERY = readFileSync(fileURLToPath(new URL('../../../gallery/styles/theme.css', import.meta.url)), 'utf8')
const themeOf = (block: RegExp): Record<string, string> =>
  Object.fromEntries([...(block.exec(GALLERY)?.[1] ?? '').matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
const THEMES: Record<string, Record<string, string>> = {
  kit: {},
  paper: themeOf(/html\[data-theme='paper'\],\n:root\s*\{([\s\S]*?)\n\}/),
  timber: themeOf(/html\[data-theme='timber'\]\s*\{([\s\S]*?)\n\}/),
}

const ENTRY = `
import { createApp, h } from 'vue'
import TextField from '${partPath('TextField.vue')}'
import NumberField from '${partPath('NumberField.vue')}'
createApp({
  render: () => h('div', { style: 'width: 320px; padding: 20px; display: grid; gap: 10px' }, [
    h(TextField, { class: 'text-ro', 'aria-label': 'text-ro', modelValue: 'S355', readonly: true }),
    h(TextField, { class: 'text-rw', 'aria-label': 'text-rw', modelValue: 'S355' }),
    h(TextField, { class: 'suffix-ro', 'aria-label': 'suffix-ro', modelValue: '6.0', suffix: 'm', readonly: true }),
    h(TextField, { class: 'notes-ro', 'aria-label': 'notes-ro', modelValue: 'fixed', multiline: true, readonly: true }),
    h(NumberField, { class: 'number-ro', 'aria-label': 'number-ro', modelValue: 210, suffix: 'kN', readonly: true }),
    h(NumberField, { class: 'number-rw', 'aria-label': 'number-rw', modelValue: 210, suffix: 'kN' }),
  ]),
}).mount('#app')
`

/** In the page: a field's box and input, their edge and text measured against the box's ground as a canvas paints them. */
const LOOK = `window.__look = (sel) => {
  const box = document.querySelector(sel), input = box.matches('input, textarea') ? box : box.querySelector('input')
  const bs = getComputedStyle(box), is = getComputedStyle(input), c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true })
  const px = (fill) => { x.clearRect(0, 0, 1, 1); x.fillStyle = bs.backgroundColor; x.fillRect(0, 0, 1, 1); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const lum = (p) => { const l = p.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const ratio = (fill) => { const a = lum(px(fill)), b = lum(px(null)); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 }
  return { edge: ratio(bs.borderTopColor), text: ratio(is.color), opacity: bs.opacity, cursor: [bs.cursor, is.cursor], caret: is.caretColor, readOnly: input.readOnly }
}
true`

type Look = { edge: number; text: number; opacity: string; cursor: [string, string]; caret: string; readOnly: boolean }
const FIELDS = ['text-ro', 'text-rw', 'suffix-ro', 'notes-ro', 'number-ro', 'number-rw'] as const
const READ_ONLY = ['text-ro', 'suffix-ro', 'notes-ro', 'number-ro'] as const

describe('the read-only look of TextField and NumberField, mounted in a browser', () => {
  let read: Record<string, Record<string, Look>>
  let focusEdge: Record<string, { rest: string; focused: string; softInk: string }>
  beforeAll(async () => {
    ;[read, focusEdge] = await withPage(await bundle(ENTRY, 'aether-textfield--readonly'), async (page) => {
      await page.evaluate(LOOK)
      const out: Record<string, Record<string, Look>> = {}
      for (const [name, tokens] of Object.entries(THEMES)) {
        await page.evaluate(`(() => { const r = document.documentElement.style; for (const [k, v] of ${JSON.stringify(Object.entries(tokens))}) r.setProperty(k, v); return true })()`)
        out[name] = {}
        for (const f of FIELDS) out[name][f] = (await page.evaluate(`window.__look('.${f}')`)) as Look
      }
      const edge = (sel: string) => `getComputedStyle(document.querySelector('${sel}')).borderTopColor`
      const focus: Record<string, { rest: string; focused: string; softInk: string }> = {}
      for (const f of ['text-ro', 'number-ro']) {
        const rest = (await page.evaluate(edge(`.${f}`))) as string
        await page.clickOn(`.${f}`)
        focus[f] = {
          rest,
          focused: (await page.evaluate(edge(`.${f}`))) as string,
          softInk: (await page.evaluate(`(() => { const e = document.createElement('i'); e.style.color = 'var(--aether-ink-soft)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`)) as string,
        }
      }
      return [out, focus] as const
    })
  }, 90_000)

  it('reads each theme from the gallery: timber is a dark ground, and its tokens reached the page', () => {
    expect(Object.keys(THEMES.timber!).length).toBeGreaterThan(10)
    expect(read.timber!['text-rw']!.text).toBeGreaterThan(4.5)
    expect(read.timber!['text-rw']!.edge).not.toBe(read.kit!['text-rw']!.edge)
  })

  it('draws a read-only field’s edge at 3:1 or more, and stronger than an editable field’s, in every palette', () => {
    for (const [name, looks] of Object.entries(read)) {
      for (const f of READ_ONLY) expect(looks[f]!.edge, `${name} ${f}`).toBeGreaterThanOrEqual(3)
      expect(looks['text-rw']!.edge, `${name}: an editable edge is the faint line`).toBeLessThan(3)
      expect(looks['number-rw']!.edge).toBeLessThan(looks['number-ro']!.edge)
    }
  })

  it('draws a read-only field’s text in the full ink an editable one has, undimmed', () => {
    for (const [name, looks] of Object.entries(read)) {
      for (const f of READ_ONLY) {
        expect(looks[f]!.text, `${name} ${f}`).toBe(looks['text-rw']!.text)
        expect(looks[f]!.opacity).toBe('1')
      }
    }
  })

  it('offers no typing on a read-only field: an arrow for the pointer and no caret, where an editable field keeps both', () => {
    const kit = read.kit!
    for (const f of READ_ONLY) {
      expect([kit[f]!.readOnly, kit[f]!.cursor[1], kit[f]!.caret], f).toEqual([true, 'default', 'rgba(0, 0, 0, 0)'])
      expect(kit[f]!.cursor[0], f).toBe('default')
    }
    for (const f of ['text-rw', 'number-rw']) {
      expect(kit[f]!.readOnly).toBe(false)
      expect(kit[f]!.cursor[1]).not.toBe('default')
      expect(kit[f]!.caret).not.toBe('rgba(0, 0, 0, 0)')
    }
  })

  it('still draws the focus edge on a read-only field, so a keyboard reader sees where it is', () => {
    for (const f of ['text-ro', 'number-ro']) {
      expect(focusEdge[f]!.focused, f).toBe(focusEdge[f]!.softInk)
      expect(focusEdge[f]!.rest).not.toBe(focusEdge[f]!.softInk)
    }
  })
})

/* Select and Switch beside their editable twins, each parent taking every change it is given, so a gesture that moves an
   editable one shows; the read-only ones must not move. */
const CHOICES = `
import { createApp, h, ref } from 'vue'
import Select from '${partPath('Select.vue')}'
import Switch from '${partPath('Switch.vue')}'
import TextField from '${partPath('TextField.vue')}'
const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }]
const v = { ro: ref('b'), rw: ref('b'), off: ref(false), on: ref(true), sw: ref(false) }
window.__log = []
const take = (key) => (x) => { window.__log.push(key + ' ' + x); v[key].value = x }
createApp({
  render: () => h('div', { style: 'width: 320px; padding: 20px; display: grid; gap: 10px; justify-items: start' }, [
    h(TextField, { class: 'text-ro', 'aria-label': 'text-ro', modelValue: 'S355', readonly: true }),
    h(Select, { class: 'select-ro', 'aria-label': 'select-ro', modelValue: v.ro.value, options, readonly: true, 'onUpdate:modelValue': take('ro') }),
    h(Select, { class: 'select-rw', 'aria-label': 'select-rw', modelValue: v.rw.value, options, 'onUpdate:modelValue': take('rw') }),
    h(Switch, { class: 'switch-off', 'aria-label': 'switch-off', modelValue: v.off.value, readonly: true, 'onUpdate:modelValue': take('off') }),
    h(Switch, { class: 'switch-on', 'aria-label': 'switch-on', modelValue: v.on.value, readonly: true, 'onUpdate:modelValue': take('on') }),
    h(Switch, { class: 'switch-rw', 'aria-label': 'switch-rw', modelValue: v.sw.value, 'onUpdate:modelValue': take('sw') }),
  ]),
}).mount('#app')
`

/** In the page: a Select's or Switch's edge, text and knob against its own ground, with its pointer, opacity and chevron. */
const CHOICE_LOOK = `window.__choice = (sel) => {
  const el = document.querySelector(sel), s = getComputedStyle(el), knob = getComputedStyle(el, '::after')
  const c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true })
  const px = (fill) => { x.clearRect(0, 0, 1, 1); x.fillStyle = s.backgroundColor; x.fillRect(0, 0, 1, 1); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const lum = (p) => { const l = p.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const ratio = (fill) => { const a = lum(px(fill)), b = lum(px(null)); return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100 }
  return { edge: ratio(s.borderTopColor), text: ratio(s.color), knob: ratio(knob.backgroundColor), ground: s.backgroundColor, opacity: s.opacity, cursor: s.cursor,
    chevron: el.tagName === 'SELECT' ? getComputedStyle(el, '::picker-icon').visibility : null, readonly: el.getAttribute('aria-readonly'), value: el.tagName === 'SELECT' ? el.value : el.checked }
}
true`

type Choice = { edge: number; text: number; knob: number; ground: string; opacity: string; cursor: string; chevron: string | null; readonly: string | null; value: string | boolean }
type Gesture = { log: string[]; value: string | boolean; open: boolean }

describe('the read-only look of Select and Switch, mounted in a browser', () => {
  let read: Record<string, Record<string, Choice>>
  let moves: Record<string, Gesture>
  let baseSelect: boolean
  beforeAll(async () => {
    ;[read, moves] = await withPage(await bundle(CHOICES, 'aether-switch--readonly'), async (page) => {
      await page.evaluate(CHOICE_LOOK)
      await page.evaluate(LOOK)
      baseSelect = (await page.evaluate(`CSS.supports('appearance', 'base-select')`)) as boolean
      const out: Record<string, Record<string, Choice>> = {}
      for (const [name, tokens] of Object.entries(THEMES)) {
        await page.evaluate(`(() => { const r = document.documentElement.style; for (const [k, v] of ${JSON.stringify(Object.entries(tokens))}) r.setProperty(k, v); return true })()`)
        // a Switch's track eases to a new ground over 0.15 s
        await page.evaluate(`new Promise((r) => setTimeout(r, 300))`)
        out[name] = {}
        for (const f of ['select-ro', 'select-rw', 'switch-off', 'switch-on', 'switch-rw']) out[name][f] = (await page.evaluate(`window.__choice('.${f}')`)) as Choice
        out[name]['text-ro'] = { ...((await page.evaluate(`window.__look('.text-ro')`)) as Choice) }
      }
      const gestures: Record<string, Gesture> = {}
      const step = async (name: string, sel: string, act: () => Promise<void>) => {
        await page.evaluate(`window.__log = []`)
        await act()
        await page.evaluate(`new Promise((r) => setTimeout(r, 50))`)
        gestures[name] = (await page.evaluate(
          `(() => { const el = document.querySelector('${sel}'); let open = false; try { open = el.matches(':open') } catch {} return { log: window.__log.slice(), value: el.tagName === 'SELECT' ? el.value : el.checked, open } })()`,
        )) as Gesture
        await page.key('Escape')
      }
      for (const f of ['select-ro', 'select-rw']) {
        await step(`${f}: a click`, `.${f}`, () => page.clickOn(`.${f}`))
        for (const key of ['ArrowDown', 'Enter', ' ', 'g', 'End']) {
          await step(`${f}: ${key === ' ' ? 'Space' : key}`, `.${f}`, async () => {
            await page.evaluate(`document.querySelector('.${f}').focus()`)
            // a letter is typed, so it carries the text a row is found by
            if (key === 'g') await page.type(key)
            else await page.key(key)
            if (key === 'Enter' || key === ' ') await page.key('ArrowDown')
          })
        }
      }
      for (const f of ['switch-off', 'switch-on', 'switch-rw']) {
        await step(`${f}: a click`, `.${f}`, () => page.clickOn(`.${f}`))
        await step(`${f}: Space`, `.${f}`, async () => {
          await page.evaluate(`document.querySelector('.${f}').focus()`)
          await page.key(' ')
        })
      }
      return [out, gestures] as const
    })
  }, 90_000)

  it('runs where the kit draws the list: Chrome with appearance: base-select', () => {
    expect(baseSelect).toBe(true)
  })

  it('draws a read-only Select as a read-only TextField is: the same edge, the full ink, undimmed, an arrow, no chevron', () => {
    for (const [name, looks] of Object.entries(read)) {
      const ro = looks['select-ro']!
      expect([ro.edge, ro.text, ro.opacity, ro.cursor, ro.chevron, ro.readonly], name).toEqual([looks['text-ro']!.edge, looks['text-ro']!.text, '1', 'default', 'hidden', 'true'])
      expect([looks['select-rw']!.cursor, looks['select-rw']!.chevron, looks['select-rw']!.readonly], `${name}: the editable twin`).toEqual(['pointer', 'visible', null])
      expect(looks['select-rw']!.edge, name).toBeLessThan(ro.edge)
    }
  })

  it('draws a read-only Switch on the surface inside the read-only edge, undimmed, its knob in the soft ink off and the cool on', () => {
    for (const [name, looks] of Object.entries(read)) {
      for (const f of ['switch-off', 'switch-on']) {
        const s = looks[f]!
        expect([s.edge, s.opacity, s.cursor, s.readonly, s.ground], `${name} ${f}`).toEqual([looks['text-ro']!.edge, '1', 'default', 'true', looks['select-ro']!.ground])
        expect(s.knob, `${name} ${f}: the knob reads on its ground`).toBeGreaterThanOrEqual(3)
      }
      expect(looks['switch-on']!.knob, `${name}: on and off are two inks`).not.toBe(looks['switch-off']!.knob)
      expect([looks['switch-rw']!.cursor, looks['switch-rw']!.readonly], `${name}: the editable twin`).toEqual(['pointer', null])
      expect(looks['switch-rw']!.ground, `${name}: the editable twin keeps its filled track`).not.toBe(looks['switch-off']!.ground)
    }
  })

  it('opens no list and moves no value on a read-only Select, by the mouse or by a key, where its editable twin does', () => {
    for (const g of ['a click', 'ArrowDown', 'Enter', 'Space', 'g', 'End']) expect(moves[`select-ro: ${g}`], g).toEqual({ log: [], value: 'b', open: false })
    // End comes after the letter that picks the last row, so the editable twin is already there and End moves nothing
    for (const g of ['a click', 'ArrowDown', 'Enter', 'Space', 'g']) {
      const rw = moves[`select-rw: ${g}`]!
      expect(rw.open || rw.log.length > 0, `the editable twin answers ${g}`).toBe(true)
    }
  })

  it('takes no toggle on a read-only Switch, by a click or by Space, where its editable twin does', () => {
    for (const g of ['a click', 'Space']) {
      expect(moves[`switch-off: ${g}`], g).toEqual({ log: [], value: false, open: false })
      expect(moves[`switch-on: ${g}`], g).toEqual({ log: [], value: true, open: false })
    }
    expect(moves['switch-rw: a click']!.log).toEqual(['sw true'])
    expect(moves['switch-rw: Space']!.log).toEqual(['sw false'])
  })
})
