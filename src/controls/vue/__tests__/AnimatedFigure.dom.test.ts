import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import AnimatedFigure from '../AnimatedFigure.vue'

/* AnimatedFigure's markup and its still frame, in jsdom: the figure and its caption, the slot inside the picture,
 * the host's attributes on the figure, and the frame it holds when reduced motion is on or comes on. jsdom draws
 * nothing and runs no animation, so the pause itself, the mark and the held frame in a real browser are
 * AnimatedFigure.course.browser.test.ts's. */

/** A reduced-motion query whose answer the test sets, and the animations getAnimations hands back. */
let reduce = false
const listeners = new Set<() => void>()
const animations = [{ currentTime: 0 as number | null }, { currentTime: 0 as number | null }]
const realMatchMedia = window.matchMedia
const realGetAnimations = Element.prototype.getAnimations

function fakeBrowser(reduced: boolean): void {
  reduce = reduced
  for (const a of animations) a.currentTime = 0
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query === '(prefers-reduced-motion: reduce)' && reduce
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  })) as unknown as typeof window.matchMedia
  Element.prototype.getAnimations = function () {
    return animations as unknown as Animation[]
  }
}

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  listeners.clear()
  window.matchMedia = realMatchMedia
  Element.prototype.getAnimations = realGetAnimations
})

const picture = () =>
  h('svg', { id: 'art', viewBox: '0 0 10 10' }, [h('rect', { width: 4, height: 4 })])

describe('AnimatedFigure', () => {
  it('is a figure in the tab order with its caption under the picture, and the slot inside the picture', () => {
    fakeBrowser(false)
    wrapper = mount(AnimatedFigure, {
      props: { caption: 'Drag a support along the beam.' },
      slots: { default: picture },
    })
    const figure = wrapper.get('figure')
    expect(figure.attributes('tabindex')).toBe('0')
    expect(figure.get('figcaption').text()).toBe('Drag a support along the beam.')
    expect(figure.attributes('aria-labelledby')).toBe(figure.get('figcaption').attributes('id'))
    expect(figure.attributes('aria-labelledby')).toBeTruthy()
    expect(figure.element.lastElementChild?.tagName).toBe('FIGCAPTION')
    expect(figure.get('.aether-animated-figure__picture #art').exists()).toBe(true)
    expect(figure.get('.aether-animated-figure__mark').attributes('aria-hidden')).toBe('true')
  })

  it("takes the host's id and class on the figure itself", () => {
    fakeBrowser(false)
    wrapper = mount(AnimatedFigure, {
      props: { caption: 'c' },
      attrs: { id: 'demo', class: 'wide' },
      slots: { default: picture },
    })
    expect(wrapper.element.tagName).toBe('FIGURE')
    expect(wrapper.attributes('id')).toBe('demo')
    expect(wrapper.classes()).toContain('wide')
  })

  it('leaves the animations where they are while motion is allowed', () => {
    fakeBrowser(false)
    wrapper = mount(AnimatedFigure, {
      props: { caption: 'c', stillAt: 1.8 },
      slots: { default: picture },
    })
    expect(animations.map((a) => a.currentTime)).toEqual([0, 0])
  })

  it('holds the frame stillAt seconds in under reduced motion, and moves it when stillAt changes', async () => {
    fakeBrowser(true)
    wrapper = mount(AnimatedFigure, {
      props: { caption: 'c', stillAt: 1.8 },
      slots: { default: picture },
    })
    expect(animations.map((a) => a.currentTime)).toEqual([1800, 1800])
    await wrapper.setProps({ stillAt: 0.5 })
    await nextTick()
    expect(animations.map((a) => a.currentTime)).toEqual([500, 500])
  })

  it('holds the frame when reduced motion comes on after mount, and stops listening once gone', () => {
    fakeBrowser(false)
    wrapper = mount(AnimatedFigure, {
      props: { caption: 'c', stillAt: 2 },
      slots: { default: picture },
    })
    expect(listeners.size).toBe(1)
    reduce = true
    for (const fn of listeners) fn()
    expect(animations.map((a) => a.currentTime)).toEqual([2000, 2000])
    wrapper.unmount()
    wrapper = undefined
    expect(listeners.size).toBe(0)
  })
})
