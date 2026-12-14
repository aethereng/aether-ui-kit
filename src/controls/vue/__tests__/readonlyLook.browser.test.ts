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
