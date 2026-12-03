import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import NumberField from '../NumberField.vue'

/* NumberField over a set of values: the arrows and the arrow keys go to the neighbouring member, a
 * number typed takes the nearest member when it is given, and the input's min and max are the set's
 * ends. The set here is unevenly spaced and arrives unsorted, with a member twice. jsdom sets no
 * badInput, so each test states it. */

const SET = [8, 2, 3, 12, 3]

afterEach(() => {
  document.body.innerHTML = ''
})

async function settled() {
  await nextTick()
  await nextTick()
}

function mountSet(modelValue: number | undefined, props: Record<string, unknown> = {}, take = true) {
  const asked: Array<number | undefined> = []
  const w = mount(NumberField, {
    props: {
      modelValue,
      values: SET,
      'onUpdate:modelValue': (v: number | undefined) => {
        asked.push(v)
        if (take) void w.setProps({ modelValue: v })
      },
      ...props,
    },
    attachTo: document.body,
  })
  const el = w.get('input').element as HTMLInputElement
  const bad = (on: boolean) => Object.defineProperty(el, 'validity', { value: { badInput: on }, configurable: true })
  bad(false)
  el.focus()
  const key = (k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
    el.dispatchEvent(e)
    return e
  }
  const press = (dir: 'up' | 'down') =>
    w.get(`[data-step="${dir}"]`).element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
  async function type(value: string) {
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await settled()
  }
  async function leave() {
    el.dispatchEvent(new FocusEvent('blur'))
    await settled()
  }
  return { w, el, asked, key, press, type, leave, bad }
}

describe('NumberField over a set: the bounds', () => {
  it('takes min and max from the set’s ends and lets any member stand off a step', () => {
    const { el } = mountSet(3, { min: -100, max: 100, step: 5 })
    expect(el.getAttribute('min')).toBe('2')
    expect(el.getAttribute('max')).toBe('12')
    expect(el.getAttribute('step')).toBe('any')
  })

  it('keeps min, max and step as given without a set, and with an empty one', () => {
    for (const values of [undefined, []]) {
      const { el, w } = mountSet(3, { values, min: 0, max: 10, step: 0.5 })
      expect([el.getAttribute('min'), el.getAttribute('max'), el.getAttribute('step')]).toEqual(['0', '10', '0.5'])
      w.unmount()
    }
  })
})

describe('NumberField over a set: the arrows and the arrow keys', () => {
  it('moves the kit’s arrows to the neighbouring member, in the set’s order', async () => {
    const { el, press, leave, asked } = mountSet(3)
    press('up')
    expect(el.value).toBe('8')
    press('up')
    expect(el.value).toBe('12')
    press('down')
    press('down')
    press('down')
    expect(el.value).toBe('2')
    await leave()
    expect(asked).toEqual([2])
  })

  it('moves the arrow keys the same way, and uses them', () => {
    const { el, key } = mountSet(3)
    expect(key('ArrowUp').defaultPrevented).toBe(true)
    expect(el.value).toBe('8')
    key('ArrowDown')
    key('ArrowDown')
    expect(el.value).toBe('2')
  })

  it('stays at an end and fires nothing past it', () => {
    const { el, key, press } = mountSet(12)
    const fired: string[] = []
    el.addEventListener('input', () => fired.push('input'))
    press('up')
    key('ArrowUp')
    expect(el.value).toBe('12')
    expect(fired).toEqual([])
  })

  it('steps from a number held that is not a member to its neighbour', () => {
    const up = mountSet(5)
    up.press('up')
    expect(up.el.value).toBe('8')
    up.w.unmount()
    const down = mountSet(5)
    down.press('down')
    expect(down.el.value).toBe('3')
  })

  it('steps from the number typed when the box reads as one', async () => {
    const { el, key, type } = mountSet(3)
    await type('9')
    key('ArrowUp')
    expect(el.value).toBe('12')
  })

  it('leaves the arrow keys to the input without a set', () => {
    const { key } = mountSet(3, { values: undefined })
    expect(key('ArrowUp').defaultPrevented).toBe(false)
  })
})

describe('NumberField over a set: a number typed', () => {
  it('takes the nearest member on leaving the box, and shows it', async () => {
    const { el, type, leave, asked } = mountSet(3)
    await type('10.9')
    await leave()
    expect(asked).toEqual([12])
    expect(el.value).toBe('12')
  })

  it('takes the larger of two members at the same distance', async () => {
    const { type, leave, asked } = mountSet(8)
    await type('2.5')
    await leave()
    expect(asked).toEqual([3])
  })

  it('takes the nearest member on Enter', async () => {
    const { el, type, asked } = mountSet(3)
    await type('6')
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await settled()
    expect(asked).toEqual([8])
  })

  it('gives nothing when the nearest member is the one held, and shows it', async () => {
    const { el, type, leave, asked } = mountSet(8)
    await type('7')
    await leave()
    expect(asked).toEqual([])
    expect(el.value).toBe('8')
  })

  it('gives an emptied box as undefined, and refuses text that is no number, as without a set', async () => {
    const empty = mountSet(8)
    await empty.type('')
    await empty.leave()
    expect(empty.asked).toEqual([undefined])
    empty.w.unmount()
    const refused = mountSet(8)
    refused.bad(true)
    await refused.type('')
    await refused.leave()
    expect(refused.asked).toEqual([])
    expect(refused.el.value).toBe('8')
  })

  it('with commit="typing", gives a member at once and waits for the commit to snap any other', async () => {
    const { type, leave, asked } = mountSet(3, { commit: 'typing' })
    await type('1')
    await type('12')
    expect(asked).toEqual([12])
    await type('9')
    expect(asked).toEqual([12])
    await leave()
    expect(asked).toEqual([12, 8])
  })
})
