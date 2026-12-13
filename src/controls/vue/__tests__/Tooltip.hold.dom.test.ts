import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import Tooltip from '../Tooltip.vue'

/* A finger held on a trigger opens the tip, a control included, and the click that ends the hold does
 * not press the control. A tap is held by Tooltip.tap.dom.test.ts, hover and keyboard focus by
 * Tooltip.focus.dom.test.ts; this file holds the long press and the `label` form. */

const WORDS = 'Nothing holds this joint against turning'
const HOLD = 500

const mountTip = (slot: string, props: Record<string, unknown> = {}) =>
  mount(Tooltip, {
    props: { text: WORDS, ...props },
    slots: { default: slot },
    attachTo: document.body,
  })
type W = ReturnType<typeof mountTip>
const isOpen = (w: W) => w.get('[role="tooltip"]').classes().includes('is-open')

const pointer = (target: Element, type: string, pointerType: string) =>
  target.dispatchEvent(
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerType }),
  )

/* A finger put down on `target`, held for `ms`, then lifted, ending in the click a lift may make. */
async function hold(w: W, target: Element, ms: number) {
  pointer(target, 'pointerdown', 'touch')
  vi.advanceTimersByTime(ms)
  await w.vm.$nextTick()
  const openWhileHeld = isOpen(w)
  pointer(target, 'pointerup', 'touch')
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await w.vm.$nextTick()
  return openWhileHeld
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('a finger held on a trigger', () => {
  it('opens the tip on a label once held, and the lift leaves it open', async () => {
    vi.useFakeTimers()
    const w = mountTip('<span data-t tabindex="0">Free to turn</span>')
    expect(await hold(w, w.get('[data-t]').element, HOLD)).toBe(true)
    expect(isOpen(w)).toBe(true)
    w.unmount()
  })

  it('opens it on a button, and the click that ends the hold does not press the button', async () => {
    vi.useFakeTimers()
    const pressed = vi.fn()
    const w = mountTip('<button type="button" aria-label="Fit view">F</button>')
    w.get('button').element.addEventListener('click', pressed)
    expect(await hold(w, w.get('button').element, HOLD)).toBe(true)
    expect(isOpen(w)).toBe(true)
    expect(pressed).not.toHaveBeenCalled()
    w.unmount()
  })

  it('opens nothing on a button lifted before the hold, and the click presses it', async () => {
    vi.useFakeTimers()
    const pressed = vi.fn()
    const w = mountTip('<button type="button" aria-label="Fit view">F</button>')
    w.get('button').element.addEventListener('click', pressed)
    expect(await hold(w, w.get('button').element, HOLD - 100)).toBe(false)
    vi.advanceTimersByTime(HOLD)
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(false)
    expect(pressed).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('opens nothing when a mouse is held down', async () => {
    vi.useFakeTimers()
    const w = mountTip('<button type="button" aria-label="Fit view">F</button>')
    pointer(w.get('button').element, 'pointerdown', 'mouse')
    vi.advanceTimersByTime(HOLD * 2)
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(false)
    w.unmount()
  })

  it("opens at once on the browser's own long-press menu, which is not shown over a label", async () => {
    vi.useFakeTimers()
    const w = mountTip('<span data-t tabindex="0">Free to turn</span>')
    const label = w.get('[data-t]').element
    pointer(label, 'pointerdown', 'touch')
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    label.dispatchEvent(menu)
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(true)
    expect(menu.defaultPrevented).toBe(true)
    w.unmount()
  })

  it('leaves a right click to the page', async () => {
    const w = mountTip('<span data-t tabindex="0">Free to turn</span>')
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    w.get('[data-t]').element.dispatchEvent(menu)
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(false)
    expect(menu.defaultPrevented).toBe(false)
    w.unmount()
  })
})

describe('the label form', () => {
  it('draws the label as a tab stop with no role, an info mark after it, described by the tip', async () => {
    const w = mountTip('Free to turn: joint beam-end', { label: true, 'data-x': 'reason' })
    await w.vm.$nextTick()
    const label = w.get('.aether-tooltip__label')
    expect(label.attributes('tabindex')).toBe('0')
    expect(label.attributes('role')).toBeUndefined()
    expect(label.attributes('data-x')).toBe('reason')
    expect(label.text()).toBe('Free to turn: joint beam-end')
    expect(label.get('svg.aether-tooltip__mark').attributes('aria-hidden')).toBe('true')
    expect(label.attributes('aria-describedby')).toBe(w.get('[role="tooltip"]').attributes('id'))
    w.unmount()
  })

  it('opens on keyboard focus of the label', async () => {
    const w = mountTip('Free to turn', { label: true })
    const label = w.get('.aether-tooltip__label').element as HTMLElement
    vi.spyOn(label, 'matches').mockImplementation(
      (sel: string) => sel === ':focus-visible' || Element.prototype.matches.call(label, sel),
    )
    label.focus()
    await w.vm.$nextTick()
    expect(isOpen(w)).toBe(true)
    w.unmount()
  })

  it('draws a plain slot, with no label and no mark, when the option is off', () => {
    const w = mountTip('<span data-t>Free to turn</span>')
    expect(w.find('.aether-tooltip__label').exists()).toBe(false)
    expect(w.find('.aether-tooltip__mark').exists()).toBe(false)
    expect(w.get('[data-t]').attributes('tabindex')).toBeUndefined()
    w.unmount()
  })
})
