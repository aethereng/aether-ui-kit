import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import TextField from '../TextField.vue'
import NumberField from '../NumberField.vue'

/* A text or number field commits on Enter or on leaving the box. While the user types, a keystroke the
 * parent accepts or refuses moves nothing under the caret; at the commit a value the parent refused snaps
 * back to the one it holds. These tests give the field a parent that refuses, and one that accepts, and
 * read the box the user sees (the input's own value, not a prop). */

afterEach(() => {
  document.body.innerHTML = ''
})

/* Two ticks: the parent's answer, then the repair that follows it. */
async function settled() {
  await nextTick()
  await nextTick()
}

describe('TextField commits on Enter or on leaving the box', () => {
  function mountText(modelValue: string, multiline = false) {
    const asked: string[] = []
    const w = mount(TextField, {
      props: { modelValue, multiline, 'onUpdate:modelValue': (v: string) => asked.push(v) },
      attachTo: document.body,
    })
    const el = w.element as HTMLInputElement | HTMLTextAreaElement
    el.focus()
    return { w, el, asked }
  }
  async function type(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await settled()
  }

  it('leaves what is typed alone while the parent refuses every keystroke', async () => {
    const { w, el, asked } = mountText('ab')
    await type(el, 'abc')
    expect(asked).toEqual(['abc'])
    expect(el.value).toBe('abc')
    await type(el, 'abcd')
    expect(el.value).toBe('abcd')
    w.unmount()
  })

  it('draws at once a value the parent answers a keystroke with', async () => {
    const w = mount(TextField, {
      props: { modelValue: 'ab', 'onUpdate:modelValue': (v: string) => void w.setProps({ modelValue: v.toUpperCase() }) },
      attachTo: document.body,
    })
    const el = w.element as HTMLInputElement
    el.focus()
    await type(el, 'abc')
    expect(el.value).toBe('ABC')
    w.unmount()
  })

  it('draws the held value again on Enter when the parent refused', async () => {
    const { w, el } = mountText('ab')
    await type(el, 'abc')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('ab')
    w.unmount()
  })

  it('draws the held value again on leaving the box when the parent refused', async () => {
    const { w, el } = mountText('ab')
    await type(el, 'abc')
    el.blur()
    await settled()
    expect(el.value).toBe('ab')
    w.unmount()
  })

  it('keeps what the parent accepted, on Enter and on leaving the box', async () => {
    const { w, el } = mountText('ab')
    await type(el, 'abc')
    await w.setProps({ modelValue: 'abc' })
    await w.get('input').trigger('keydown.enter')
    el.blur()
    await settled()
    expect(el.value).toBe('abc')
    w.unmount()
  })

  it('draws what the parent answered when it answered with another value', async () => {
    const { w, el } = mountText('ab')
    await type(el, 'abc')
    await w.setProps({ modelValue: 'ABC' })
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('ABC')
    w.unmount()
  })

  it('does not treat the Enter that confirms an IME candidate as a commit', async () => {
    const { w, el } = mountText('ab')
    await type(el, 'abc')
    await w.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    await settled()
    expect(el.value).toBe('abc')
    w.unmount()
  })

  it('leaves a textarea alone on Enter, which is a new line there, and draws the held value on leaving it', async () => {
    const { w, el } = mountText('ab', true)
    await type(el, 'ab\nc')
    await w.get('textarea').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('ab\nc')
    el.blur()
    await settled()
    expect(el.value).toBe('ab')
    w.unmount()
  })
})

describe('NumberField taking each number as it is typed settles on Enter or on leaving the box', () => {
  function mountNumber(modelValue: number | undefined) {
    const asked: Array<number | undefined> = []
    const w = mount(NumberField, {
      props: { modelValue, commit: 'typing', 'onUpdate:modelValue': (v: number | undefined) => asked.push(v) },
      attachTo: document.body,
    })
    const el = w.get('input').element as HTMLInputElement
    Object.defineProperty(el, 'validity', { value: { badInput: false }, configurable: true })
    el.focus()
    return { w, el, asked }
  }
  async function type(el: HTMLInputElement, value: string) {
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await settled()
  }

  it('leaves what is typed alone while the parent refuses every number', async () => {
    const { w, el, asked } = mountNumber(2)
    await type(el, '9')
    expect(asked).toEqual([9])
    expect(el.value).toBe('9')
    w.unmount()
  })

  it('draws the held number again on Enter when the parent refused', async () => {
    const { w, el } = mountNumber(2)
    await type(el, '9')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('draws the held number again on leaving the box when the parent refused', async () => {
    const { w, el } = mountNumber(2)
    await type(el, '9')
    el.blur()
    await settled()
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('keeps what the parent accepted, on Enter and on leaving the box', async () => {
    const { w, el } = mountNumber(2)
    await type(el, '9')
    await w.setProps({ modelValue: 9 })
    await w.get('input').trigger('keydown.enter')
    el.blur()
    await settled()
    expect(el.value).toBe('9')
    w.unmount()
  })

  it('draws an empty box when the parent holds no number and refused the one typed', async () => {
    const { w, el } = mountNumber(undefined)
    await type(el, '9')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('')
    w.unmount()
  })

  it('leaves an unfinished number alone while it is typed and draws the held one on leaving the box', async () => {
    const { w, el, asked } = mountNumber(2)
    Object.defineProperty(el, 'validity', { value: { badInput: true }, configurable: true })
    await type(el, '')
    expect(asked).toEqual([])
    el.blur()
    await settled()
    expect(el.value).toBe('2')
    w.unmount()
  })

  it('does not treat the Enter that confirms an IME candidate as a commit', async () => {
    const { w, el } = mountNumber(2)
    await type(el, '9')
    await w.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    await settled()
    expect(el.value).toBe('9')
    w.unmount()
  })
})

/* A parent that takes every number, as `v-model` does, so each commit comes back to the field as its
 * new `modelValue`. Keys go in one at a time: the box's text grows by one key, and a text that is not
 * yet a number ("-", "-0.", "1e") reads back as '' with badInput set, as a browser reports it. Each
 * key says which of the two it is. Before each key the box holds what the field left there, so a
 * field that rewrites its own box is seen by the key that follows. */
describe('NumberField keeps the text typed while it reads as the number held', () => {
  function mountTaking(modelValue: number | undefined) {
    const asked: Array<number | undefined> = []
    const w = mount(NumberField, {
      props: {
        modelValue,
        commit: 'typing',
        'onUpdate:modelValue': (v: number | undefined) => {
          asked.push(v)
          void w.setProps({ modelValue: v })
        },
      },
      attachTo: document.body,
    })
    const el = w.get('input').element as HTMLInputElement
    el.focus()
    let text = el.value
    let unfinishedLast = false
    async function key(k: string, unfinished = false) {
      if (!(unfinishedLast && el.value === '')) text = el.value
      text += k
      unfinishedLast = unfinished
      Object.defineProperty(el, 'validity', { value: { badInput: unfinished }, configurable: true })
      el.value = unfinished ? '' : text
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await settled()
    }
    async function clear() {
      Object.defineProperty(el, 'validity', { value: { badInput: false }, configurable: true })
      el.value = ''
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await settled()
      text = ''
      unfinishedLast = false
    }
    return { w, el, asked, key, clear }
  }

  it('commits -0.5 typed key by key, and the box reads -0.5', async () => {
    const { w, el, asked, key, clear } = mountTaking(6)
    await clear()
    await key('-', true)
    await key('0')
    expect(el.value).toBe('-0')
    await key('.', true)
    await key('5')
    expect(asked.at(-1)).toBe(-0.5)
    expect(w.props('modelValue')).toBe(-0.5)
    expect(el.value).toBe('-0.5')
    w.unmount()
  })

  it('keeps -0 as typed, through Enter and leaving the box', async () => {
    const { w, el, asked, key, clear } = mountTaking(6)
    await clear()
    await key('-', true)
    await key('0')
    expect(Object.is(asked.at(-1), -0)).toBe(true)
    expect(el.value).toBe('-0')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('-0')
    el.blur()
    await settled()
    expect(el.value).toBe('-0')
    w.unmount()
  })

  it('keeps 1e1 as typed, so the next key adds to what the user sees', async () => {
    const { w, el, asked, key, clear } = mountTaking(6)
    await clear()
    await key('1')
    await key('e', true)
    await key('1')
    expect(asked.at(-1)).toBe(10)
    expect(el.value).toBe('1e1')
    await key('0')
    expect(asked.at(-1)).toBe(1e10)
    expect(el.value).toBe('1e10')
    w.unmount()
  })

  it('keeps 0.10 as typed on Enter and on leaving the box, holding 0.1', async () => {
    const { w, el, key, clear } = mountTaking(6)
    await clear()
    await key('0')
    await key('.', true)
    await key('1')
    await key('0')
    expect(w.props('modelValue')).toBe(0.1)
    expect(el.value).toBe('0.10')
    await w.get('input').trigger('keydown.enter')
    await settled()
    expect(el.value).toBe('0.10')
    el.blur()
    await settled()
    expect(el.value).toBe('0.10')
    w.unmount()
  })

  it('commits nothing for a bad entry and draws the held number on leaving the box', async () => {
    const { w, el, asked, key, clear } = mountTaking(6)
    await clear()
    await key('1')
    await key('e', true)
    expect(asked).toEqual([undefined, 1])
    el.blur()
    await settled()
    expect(el.value).toBe('1')
    w.unmount()
  })

  it('draws a new number from the parent over the text typed', async () => {
    const { w, el, key, clear } = mountTaking(6)
    await clear()
    await key('1')
    await key('e', true)
    await key('1')
    expect(el.value).toBe('1e1')
    await w.setProps({ modelValue: 3 })
    await settled()
    expect(el.value).toBe('3')
    w.unmount()
  })
})
