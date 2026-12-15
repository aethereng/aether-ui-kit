import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Select from '../Select.vue'

/* Select's `repick` where the page does not know the `:open` pseudo-class, as a browser without the customizable select
 * does not: there `matches(':open')` throws a SyntaxError, which is stubbed here. A row the page gets events for, picked
 * again, still emits it. Select.repick.browser.test.ts covers the list Chrome draws. */
const matches = Element.prototype.matches
beforeEach(() => {
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector.includes(':open')) throw new DOMException(`'${selector}' is not a valid selector`, 'SyntaxError')
    return matches.call(this, selector)
  })
})
afterEach(() => {
  vi.restoreAllMocks()
})

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
]

/** The mouse released on a row, then the click the select gets for it, the value unmoved. */
function pick(w: ReturnType<typeof mount>, value: string) {
  const row = w.find(`option[value="${value}"]`).element
  row.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  w.element.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }))
}

describe('Select repick where :open is unknown', () => {
  it('is a page that does not know :open', () => {
    expect(() => document.createElement('select').matches(':open')).toThrow()
    expect(document.createElement('select').matches('select')).toBe(true)
  })

  it('emits repick for the shown row picked again, and nothing for a row not shown', () => {
    const w = mount(Select, { props: { modelValue: 'b', options: OPTIONS }, attachTo: document.body })
    pick(w, 'b')
    expect(w.emitted('repick')).toEqual([['b']])
    pick(w, 'a')
    expect([w.emitted('repick'), w.emitted('update:modelValue')]).toEqual([[['b']], undefined])
    w.unmount()
  })
})
