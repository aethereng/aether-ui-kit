import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FigureLine from '../FigureLine.vue'
import { stylesOf, declared } from '../../../__tests__/sfcRules'

/* What the line reads as, what each value is in the document, and what it leaves to its holder. */

const line = (template: string, values: Record<string, number | { value: number; text: string }>, extra: Record<string, unknown> = {}) =>
  mount(FigureLine, { props: { template, values, ...extra } })

describe('FigureLine reads as one sentence', () => {
  it('is one inline element whose text is the whole line, values in place', () => {
    const w = line('Peak {t} °C after {s} s', { t: 81.4, s: 12 })
    expect(w.element.tagName).toBe('SPAN')
    expect(w.element.textContent).toBe('Peak 81.4 °C after 12 s')
    expect(w.element.querySelectorAll('[aria-live], [role], [aria-hidden]')).toHaveLength(0)
  })

  it('keeps the words round a value at the start and at the end', () => {
    expect(line('{a} up to {b}', { a: 1, b: 2 }).element.textContent).toBe('1 up to 2')
  })
})

describe('FigureLine’s values', () => {
  it('draws each value as a <data> with its number in value', () => {
    const w = line('Peak {t} °C after {s} s', { t: 81.4, s: 12 })
    const data = w.findAll('data')
    expect(data.map((d) => d.attributes('value'))).toEqual(['81.4', '12'])
    expect(data.map((d) => d.text())).toEqual(['81.4', '12'])
  })

  it('draws a plain number by format, and a { value, text } by its own text', () => {
    const w = line('Flow {q} L/min at {p} bar', { q: { value: 2.5, text: '2.50' }, p: 1.8 }, { format: (v: number) => v.toFixed(2) })
    const data = w.findAll('data')
    expect(data.map((d) => d.attributes('value'))).toEqual(['2.5', '1.8'])
    expect(data.map((d) => d.text())).toEqual(['2.50', '1.80'])
  })

  it('shows pending for a name with no value, an ellipsis by default, and no <data> for it', () => {
    const w = line('Peak {t} °C after {s} s', { t: 81.4 })
    expect(w.element.textContent).toBe('Peak 81.4 °C after … s')
    expect(w.findAll('data')).toHaveLength(1)
    expect(w.get('.aether-figure-line__pending').text()).toBe('…')
    expect(line('Peak {t} °C', {}, { pending: 'not yet' }).element.textContent).toBe('Peak not yet °C')
  })

  it('draws nothing for a value the template does not name', () => {
    const w = line('Peak {t} °C', { t: 81.4, unused: 7 })
    expect(w.element.textContent).toBe('Peak 81.4 °C')
    expect(w.findAll('data')).toHaveLength(1)
  })

  it('reads a name only by its own key, so a name an object inherits is pending', () => {
    expect(line('{toString}', {}).element.textContent).toBe('…')
  })

  it('follows the values as they arrive', async () => {
    const w = line('after {s} s', {})
    expect(w.element.textContent).toBe('after … s')
    await w.setProps({ values: { s: 12 } })
    expect(w.element.textContent).toBe('after 12 s')
  })
})

describe('FigureLine’s look', () => {
  it('sets figures of one width on a value and no colour, ground or face anywhere', () => {
    const sheet = stylesOf('controls/vue/FigureLine.vue')
    expect(declared(sheet, '.aether-figure-line__value')['font-variant-numeric']).toBe('tabular-nums')
    for (const rule of Array.from(sheet.cssRules) as CSSStyleRule[]) {
      expect(Array.from(rule.style).filter((p) => /^(color|background|font-family|font-size|border)/.test(p)), rule.selectorText).toEqual([])
    }
    sheet.ownerNode?.remove()
  })
})
