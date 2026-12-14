import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NumberField from '../NumberField.vue'
import SearchField from '../SearchField.vue'

/* A read-only NumberField: the input itself is read-only, whether the caller sets the prop or writes the
 * attribute, and the kit's arrows and the arrow keys over a set do not step it. Typing and the wheel are
 * the input's own, so NumberField.readonly.browser.test.ts presses them in a real Chrome. */

afterEach(() => {
  document.body.innerHTML = ''
})

function press(el: Element) {
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
}

function mountField(props: Record<string, unknown>, attrs: Record<string, unknown> = {}) {
  const asked: Array<number | undefined> = []
  const seen: string[] = []
  const w = mount(NumberField, {
    props: { modelValue: 2, step: 1, min: 0, max: 9, 'onUpdate:modelValue': (v: number | undefined) => asked.push(v), ...props },
    attrs,
    attachTo: document.body,
  })
  const input = w.get('input').element as HTMLInputElement
  Object.defineProperty(input, 'validity', { value: { badInput: false }, configurable: true })
  input.addEventListener('input', () => seen.push('input'))
  input.addEventListener('change', () => seen.push('change'))
  return { w, input, asked, seen, up: w.get('[data-step="up"]').element, down: w.get('[data-step="down"]').element }
}

describe('a read-only NumberField', () => {
  it('makes the input read-only and marks the box, from the prop and from the attribute alike', () => {
    for (const [props, attrs] of [[{ readonly: true }, {}], [{}, { readonly: '' }]] as const) {
      const { w, input } = mountField(props, attrs)
      expect(input.readOnly).toBe(true)
      expect(w.get('.aether-numberfield').classes()).toContain('aether-numberfield--readonly')
      expect(w.get('.aether-numberfield').attributes('readonly')).toBeUndefined()
      w.unmount()
    }
  })

  it('is not stepped by a press on its arrows, and fires nothing', () => {
    const { w, input, up, down, asked, seen } = mountField({ readonly: true })
    press(up)
    press(down)
    expect([input.value, asked, seen]).toEqual(['2', [], []])
    w.unmount()
  })

  it('is not stepped by the arrow keys over a set', async () => {
    const { w, input, asked, seen } = mountField({ readonly: true, values: [1, 2, 3] })
    await w.get('input').trigger('keydown', { key: 'ArrowUp' })
    await w.get('input').trigger('keydown', { key: 'ArrowDown' })
    expect([input.value, asked, seen]).toEqual(['2', [], []])
    w.unmount()
  })

  it('steps when it is not read-only: the same press and the same keys move the editable field', async () => {
    const { w, input, up, seen } = mountField({})
    expect(input.readOnly).toBe(false)
    expect(w.get('.aether-numberfield').classes()).not.toContain('aether-numberfield--readonly')
    press(up)
    expect([input.value, seen]).toEqual(['3', ['input', 'change']])
    w.unmount()
    const set = mountField({ values: [1, 2, 3] })
    await set.w.get('input').trigger('keydown', { key: 'ArrowUp' })
    expect(set.input.value).toBe('3')
    set.w.unmount()
  })
})

describe('the control split sends the form-control attributes to the input', () => {
  it('gives SearchField’s input a caller’s readonly, required, form and list, and leaves none on the box', () => {
    const w = mount(SearchField, { props: { modelValue: '' }, attrs: { readonly: '', required: '', form: 'f1', list: 'l1', 'data-x': 'box' } })
    const input = w.get('input')
    expect([input.attributes('readonly'), input.attributes('required'), input.attributes('form'), input.attributes('list')]).toEqual(['', '', 'f1', 'l1'])
    const box = w.element as HTMLElement
    expect(['readonly', 'required', 'form', 'list'].filter((a) => box.hasAttribute(a))).toEqual([])
    expect(box.getAttribute('data-x')).toBe('box')
    w.unmount()
  })
})
