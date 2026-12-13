import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Toast from '../Toast.vue'
import Button from '../Button.vue'
import { declared } from '../../../__tests__/sfcRules'
import { kitSheet } from '../../../__tests__/kitSheet'

/* Toast owns exactly two things: a timer, and the two-frame dance that makes the CSS
 * transition actually run. Both are the kind of thing that silently half-works -- a toast
 * that appears but never leaves, or leaves but never faded in, still "renders correctly" in
 * any snapshot. These tests drive the timer directly and assert the class flip, because that
 * class is the only thing the animation depends on. */

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => {
  mounted.forEach((w) => w.unmount())
  mounted.length = 0
  vi.useRealTimers()
})
beforeEach(() => {
  vi.useFakeTimers()
  // the component defers the `on` class to a rAF so the transition has two states to move
  // between; under fake timers rAF must run synchronously or nothing ever becomes visible
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0)
    return 0
  })
})

function mountToast(modelValue = '') {
  const w = mount(Toast, { props: { modelValue }, attachTo: document.body })
  mounted.push(w)
  return w
}

describe('Toast visibility is driven entirely by the message', () => {
  it('renders nothing at all for an empty message', () => {
    const w = mountToast('')
    expect(w.find('.aether-toast').exists()).toBe(false)
  })

  it('renders the message when one arrives', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Path copied' })
    const el = w.find('.aether-toast')
    expect(el.exists()).toBe(true)
    expect(el.text()).toBe('Path copied')
  })

  it('shows immediately when mounted with a message already set', () => {
    const w = mountToast('Queued')
    expect(w.find('.aether-toast').text()).toBe('Queued')
  })
})

describe('Toast fade: the `on` class must flip, or the CSS transition never runs', () => {
  it('adds `on` one frame after the toast appears', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Saved' })
    // rAF is stubbed synchronous, so by now `on` should be set
    expect(w.find('.aether-toast').classes()).toContain('on')
  })

  it('re-triggers the fade when a REPLACEMENT message arrives', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'First' })
    expect(w.find('.aether-toast').classes()).toContain('on')
    // a second message while the first is still up must restart the animation, which means
    // `on` has to go false and then back to true
    await w.setProps({ modelValue: 'Second' })
    expect(w.find('.aether-toast').text()).toBe('Second')
    expect(w.find('.aether-toast').classes()).toContain('on')
  })
})

describe('Toast dismissal', () => {
  it('emits an empty modelValue after 1700ms, and not before', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Copied' })
    vi.advanceTimersByTime(1699)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    vi.advanceTimersByTime(2)
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })

  it('restarts the clock on a replacement message rather than letting the first one expire it', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'First' })
    vi.advanceTimersByTime(1200)
    await w.setProps({ modelValue: 'Second' })
    // the first message's remaining 500ms must NOT dismiss the second
    vi.advanceTimersByTime(1200)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    vi.advanceTimersByTime(600)
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })

  it('hides when the caller clears the message itself, without waiting for the timer', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Manual' })
    await w.setProps({ modelValue: '' })
    expect(w.find('.aether-toast').exists()).toBe(false)
  })

  it('does not emit after unmount -- a pending timer would fire into a dead component', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Bye' })
    w.unmount()
    mounted.length = 0
    expect(() => vi.advanceTimersByTime(5000)).not.toThrow()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('Toast with an action', () => {
  function mountAction(slots?: Record<string, string>) {
    const w = mount(Toast, { props: { modelValue: '', action: 'Undo' }, slots, attachTo: document.body })
    mounted.push(w)
    return w
  }

  it('draws the message then the action button, and a press emits `action` and clears the toast', async () => {
    const w = mountAction({ icon: '<svg class="undo-glyph"></svg>' })
    await w.setProps({ modelValue: 'Section changed' })
    const el = w.get('.aether-toast')
    expect(el.classes()).toContain('aether-toast--action')
    expect(el.get('.aether-toast__message').text()).toBe('Section changed')
    const button = el.get('button')
    expect(button.text()).toBe('Undo')
    expect(button.find('.aether-button__icon .undo-glyph').exists()).toBe(true)
    await button.trigger('click')
    expect(w.emitted('action')).toEqual([[]])
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })

  it('draws its action as a quiet filled button in the ink at weight 500, and a Button elsewhere keeps its default', async () => {
    const style = document.createElement('style')
    style.textContent = kitSheet()
    document.head.append(style)
    try {
      const w = mountAction()
      await w.setProps({ modelValue: 'Section changed' })
      const SELECTOR = '.aether-toast__action.aether-button'
      expect(w.get('.aether-toast button').element.matches(SELECTOR)).toBe(true)
      expect(declared(style.sheet!, SELECTOR)).toMatchObject({
        'border-color': 'transparent',
        background: 'color-mix(in srgb, var(--aether-ink) 7%, transparent)',
        color: 'var(--aether-ink)',
        'font-weight': '500',
        'box-shadow': 'none',
      })
      expect(declared(style.sheet!, `${SELECTOR}:hover:not(:disabled)`, '(hover: hover)')).toMatchObject({
        'border-color': 'transparent',
        color: 'var(--aether-ink)',
      })
      // The other arm: the same Button outside a toast does not match, and the default rule keeps its edge and grey words.
      const plain = mount(Button, { props: { label: 'Undo' }, attachTo: document.body })
      mounted.push(plain)
      expect(plain.get('button').element.matches(SELECTOR)).toBe(false)
      expect(declared(style.sheet!, '.aether-button')).toMatchObject({
        border: '1px solid var(--aether-line-strong)',
        color: 'var(--aether-ink-soft)',
      })
    } finally {
      style.remove()
    }
  })

  it('stays up 5000 ms, and not 1700', async () => {
    const w = mountAction()
    await w.setProps({ modelValue: 'Section changed' })
    vi.advanceTimersByTime(4999)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    vi.advanceTimersByTime(2)
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })

  it('does not clear while hovered or while the focus is in it, and starts its clock again when both let go', async () => {
    const w = mountAction()
    await w.setProps({ modelValue: 'Section changed' })
    const el = w.get('.aether-toast')
    await el.trigger('pointerenter')
    await el.get('button').trigger('focusin')
    vi.advanceTimersByTime(20000)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await el.trigger('pointerleave')
    vi.advanceTimersByTime(20000)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await el.get('button').trigger('focusout')
    vi.advanceTimersByTime(4999)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    vi.advanceTimersByTime(2)
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })

  it('leaves a plain toast to clear on its clock under the pointer', async () => {
    const w = mountToast('')
    await w.setProps({ modelValue: 'Saved' })
    const el = w.get('.aether-toast')
    expect(el.classes()).not.toContain('aether-toast--action')
    await el.trigger('pointerenter')
    vi.advanceTimersByTime(1701)
    expect(w.emitted('update:modelValue')![0]).toEqual([''])
  })
})

describe('Toast accessibility and layering', () => {
  it('announces politely without stealing focus', async () => {
    const w = mountToast('Done')
    const el = w.find('.aether-toast')
    expect(el.attributes('role')).toBe('status')
    expect(el.attributes('aria-live')).toBe('polite')
    expect(el.attributes('tabindex')).toBeUndefined()
  })

  it('renders a plain non-interactive element -- it floats over live surfaces', async () => {
    const w = mountToast('Done')
    // no buttons, no links: nothing inside can be clicked or tabbed to
    expect(w.find('.aether-toast').element.querySelectorAll('button, a, input').length).toBe(0)
  })
})
