import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import NumberField from '../NumberField.vue'
import { stylesOf } from '../../../__tests__/sfcRules'

/* NumberField hides the browser's arrows, which take their colours from the page's `color-scheme` and
 * were a white box on a dark theme in a page that declares none, and draws its own pair. A press steps
 * the input the browser's way (min, max and step), holding repeats, and the input stays the one spin
 * button a reader meets. The look was measured in a real Chrome in the round that drew it. */

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

function press(el: Element, type = 'pointerdown', button = 0) {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button }))
}

function mountField(props: Record<string, unknown> = {}) {
  const asked: Array<number | undefined> = []
  const seen: string[] = []
  const w = mount(NumberField, {
    props: { modelValue: 2, step: 0.5, min: 0, max: 3, 'onUpdate:modelValue': (v: number | undefined) => asked.push(v), ...props },
    attachTo: document.body,
  })
  const input = w.get('input').element as HTMLInputElement
  Object.defineProperty(input, 'validity', { value: { badInput: false }, configurable: true })
  input.addEventListener('input', () => seen.push('input'))
  input.addEventListener('change', () => seen.push('change'))
  const up = w.get('[data-step="up"]').element
  const down = w.get('[data-step="down"]').element
  return { w, input, up, down, asked, seen }
}

describe('NumberField draws its own arrows', () => {
  it('steps by the step on a press, and fires input and change as the browser’s arrows do', () => {
    const { w, input, up, down, seen } = mountField()
    press(up)
    expect(input.value).toBe('2.5')
    press(down)
    press(down)
    expect(input.value).toBe('1.5')
    expect(seen).toEqual(['input', 'change', 'input', 'change', 'input', 'change'])
    w.unmount()
  })

  it('keeps the caret in the input, so leaving the box gives the number stepped to', async () => {
    const { w, input, up, asked } = mountField()
    press(up)
    expect(document.activeElement).toBe(input)
    input.dispatchEvent(new FocusEvent('blur'))
    await nextTick()
    expect(asked).toEqual([2.5])
    w.unmount()
  })

  it('stops at max and at min', () => {
    const { w, input, up, down } = mountField({ modelValue: 3 })
    press(up)
    expect(input.value).toBe('3')
    for (let i = 0; i < 10; i++) press(down)
    expect(input.value).toBe('0')
    w.unmount()
  })

  it('steps again while the mouse is held, and stops when it is let go', () => {
    vi.useFakeTimers()
    const { w, input, up } = mountField({ modelValue: 0, max: 100, step: 1 })
    press(up)
    expect(input.value).toBe('1')
    vi.advanceTimersByTime(399)
    expect(input.value).toBe('1')
    vi.advanceTimersByTime(1 + 60 * 3)
    expect(input.value).toBe('5')
    window.dispatchEvent(new MouseEvent('pointerup'))
    vi.advanceTimersByTime(1000)
    expect(input.value).toBe('5')
    w.unmount()
  })

  it('stops when the mouse leaves the arrow', () => {
    vi.useFakeTimers()
    const { w, input, up } = mountField({ modelValue: 0, max: 100, step: 1 })
    press(up)
    press(up, 'pointerleave')
    vi.advanceTimersByTime(1000)
    expect(input.value).toBe('1')
    w.unmount()
  })

  it('does nothing for a button other than the main one', () => {
    const { w, input, up } = mountField()
    press(up, 'pointerdown', 2)
    expect(input.value).toBe('2')
    w.unmount()
  })

  it('does nothing on a disabled field', () => {
    const { w, input, up, seen } = mountField({ disabled: true })
    press(up)
    expect(input.value).toBe('2')
    expect(seen).toEqual([])
    w.unmount()
  })

  it('leaves the input the one control a reader meets: the pair is hidden from it and takes no tab stop', () => {
    const { w, input } = mountField()
    const pair = w.get('.aether-numberfield__arrows').element
    expect(input.type).toBe('number')
    expect(pair.getAttribute('aria-hidden')).toBe('true')
    expect(pair.querySelectorAll('button, [tabindex], input').length).toBe(0)
    w.unmount()
  })
})

describe('NumberField’s sheet', () => {
  const sheet = stylesOf('controls/vue/NumberField.vue')
  const rules = Array.from(sheet.cssRules)
  const text = (pred: (r: CSSStyleRule) => boolean) =>
    rules.filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && pred(r)).map((r) => r.cssText).join('\n')

  it('hides the browser’s arrows', () => {
    const spin = text((r) => r.selectorText.includes('::-webkit-inner-spin-button'))
    expect(spin).toMatch(/appearance:\s*none/)
    expect(spin).toContain('::-webkit-outer-spin-button')
    expect(text((r) => r.selectorText === ".aether-numberfield input[type='number']" || r.selectorText === '.aether-numberfield input[type="number"]')).toMatch(/appearance:\s*textfield/)
  })

  it('draws its pair in the theme’s ink, and none under a coarse pointer', () => {
    expect(text((r) => r.selectorText === '.aether-numberfield__arrow')).toContain('var(--aether-ink-soft)')
    const coarse = rules
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText === '(pointer: coarse)')
      .flatMap((m) => Array.from(m.cssRules))
      .map((r) => r.cssText)
      .join('\n')
    expect(coarse).toMatch(/\.aether-numberfield__arrows\s*\{\s*display:\s*none/)
  })
})
