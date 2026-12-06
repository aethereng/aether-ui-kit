import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import NumberField from '../NumberField.vue'

/* By default NumberField gives the number typed on Enter or on leaving the box, once, and only when it
 * differs from the number held; Escape puts the held number back. These tests read what the parent is
 * asked and the box the user sees (the input's own value). jsdom sets no badInput, so each test states it. */

afterEach(() => {
  document.body.innerHTML = ''
})

async function settled() {
  await nextTick()
  await nextTick()
}

function mountLeave(modelValue: number | undefined, take = false) {
  const asked: Array<number | undefined> = []
  const w = mount(NumberField, {
    props: {
      modelValue,
      'onUpdate:modelValue': (v: number | undefined) => {
        asked.push(v)
        if (take) void w.setProps({ modelValue: v })
      },
    },
    attachTo: document.body,
  })
  const el = w.get('input').element as HTMLInputElement
  const bad = (on: boolean) => Object.defineProperty(el, 'validity', { value: { badInput: on }, configurable: true })
  bad(false)
  el.focus()
  async function type(value: string, unfinished = false) {
    bad(unfinished)
    el.value = unfinished ? '' : value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await settled()
  }
  return { w, el, asked, type, bad }
}

describe('NumberField gives the number on Enter or on leaving the box', () => {
  it('gives nothing while the number is typed', async () => {
    const { w, el, asked, type } = mountLeave(2)
    await type('1')
    await type('12')
    expect(asked).toEqual([])
    expect(el.value).toBe('12')
    w.unmount()
  })

  it('gives the number once on Enter', async () => {
    const { w, el, asked, type } = mountLeave(2, true)
    await type('12')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(asked).toEqual([12])
    expect(el.value).toBe('12')
    w.unmount()
  })

  it('gives the number once on leaving the box', async () => {
    const { w, asked, type, el } = mountLeave(2, true)
    await type('12')
    el.blur()
    await settled()
    expect(asked).toEqual([12])
    w.unmount()
  })

  it('gives nothing when the box is left on the number held, or on text that reads as it', async () => {
    const { w, el, asked, type } = mountLeave(0.1)
    el.blur()
    el.focus()
    await type('0.10')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(asked).toEqual([])
    expect(el.value).toBe('0.10')
    w.unmount()
  })

  it('gives a box emptied as undefined', async () => {
    const { w, asked, type, el } = mountLeave(5)
    await type('')
    el.blur()
    await settled()
    expect(asked).toEqual([undefined])
    w.unmount()
  })

  it('shows the held number again when the parent refuses the one given', async () => {
    const { w, el, asked, type } = mountLeave(2)
    await type('9')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(asked).toEqual([9])
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('gives nothing for text that is no number, and shows the held number on leaving', async () => {
    const { w, el, asked, type } = mountLeave(2)
    await type('1e', true)
    el.blur()
    await settled()
    expect(asked).toEqual([])
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('takes no Enter that confirms an IME candidate', async () => {
    const { w, asked, type } = mountLeave(2)
    await type('9')
    await w.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(asked).toEqual([])
    w.unmount()
  })
})

describe('NumberField puts the held number back on Escape', () => {
  it('puts it back over a number typed, uses the key, and gives nothing on leaving', async () => {
    const { w, el, asked, type } = mountLeave(2)
    await type('9')
    const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    el.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)
    expect(el.value).toBe('2')
    el.blur()
    await settled()
    expect(asked).toEqual([])
    w.unmount()
  })

  it('puts it back over text that is no number', async () => {
    const { w, el, type, bad } = mountLeave(2)
    await type('1e', true)
    const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    el.dispatchEvent(press)
    bad(false)
    expect(press.defaultPrevented).toBe(true)
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('leaves the key to what holds the field when nothing is typed', async () => {
    const { w, el } = mountLeave(2)
    const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    el.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(false)
    w.unmount()
  })
})

describe('NumberField names its input', () => {
  it('puts id and aria-* on the input, and class and data-* on the box', () => {
    const w = mount(NumberField, {
      props: { modelValue: 1 },
      attrs: { id: 'tol', 'aria-label': 'Tolerance', 'aria-describedby': 'tol-note', class: 'mine', 'data-setting': 'tol' },
    })
    const input = w.get('input')
    expect(input.attributes('id')).toBe('tol')
    expect(input.attributes('aria-label')).toBe('Tolerance')
    expect(input.attributes('aria-describedby')).toBe('tol-note')
    expect(w.element.getAttribute('id')).toBeNull()
    expect(w.element.getAttribute('aria-label')).toBeNull()
    expect(w.classes()).toContain('mine')
    expect(w.classes()).toContain('aether-numberfield')
    expect(w.attributes('data-setting')).toBe('tol')
    w.unmount()
  })

  it('puts inputmode and the other attributes a form control reads on the input, where a phone reads them', () => {
    const w = mount(NumberField, {
      props: { modelValue: 1 },
      attrs: { inputmode: 'decimal', enterkeyhint: 'done', name: 'tol', autocomplete: 'off' },
    })
    const input = w.get('input')
    expect(input.attributes('inputmode')).toBe('decimal')
    expect(input.attributes('enterkeyhint')).toBe('done')
    expect(input.attributes('name')).toBe('tol')
    expect(input.attributes('autocomplete')).toBe('off')
    for (const a of ['inputmode', 'enterkeyhint', 'name', 'autocomplete']) expect(w.element.getAttribute(a)).toBeNull()
    w.unmount()
  })

  it('lets a <label for> name the input', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    host.innerHTML = '<label for="steps">Load steps</label>'
    const w = mount(NumberField, { props: { modelValue: 1 }, attrs: { id: 'steps' }, attachTo: host })
    const label = host.querySelector('label') as HTMLLabelElement
    expect(label.control).toBe(w.get('input').element)
    w.unmount()
  })
})
