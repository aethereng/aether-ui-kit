import { describe, it, expect, afterEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import StepControl from '../StepControl.vue'
import RadioGroup from '../RadioGroup.vue'
import Button from '../Button.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'
import type { StepItem } from '../../core/types'

/* What the control is made of, what each of its presses asks for, and what it leaves alone: the page's
 * keys, and its own focus when a press disables the button pressed. */

const steps: StepItem[] = [
  { id: 'a', label: 'First' },
  { id: 'b', label: 'Second' },
  { id: 'c', label: 'Third' },
  { id: 'd', label: 'Fourth' },
]

const held: VueWrapper[] = []
afterEach(() => held.splice(0).forEach((w) => w.unmount()))

/** Mounted under a parent that takes what it asks for, unless `refuse`. */
function mountSteps(modelValue = 'b', extra: Record<string, unknown> = {}, refuse = false) {
  const w = mount(StepControl, {
    props: {
      steps,
      modelValue,
      backLabel: 'Back',
      nextLabel: 'Next',
      ariaLabel: 'Step',
      'onUpdate:modelValue': (id: string) => {
        if (!refuse) void w.setProps({ modelValue: id })
      },
      ...extra,
    },
    attachTo: document.body,
  })
  held.push(w)
  return w
}

const buttons = (w: VueWrapper) => w.findAllComponents(Button).map((b) => b.element as HTMLButtonElement)
const dots = (w: VueWrapper) => w.findAll('[role="radio"]').map((d) => d.element as HTMLButtonElement)
const count = (w: VueWrapper) => w.get('.aether-step-control__count')
const asked = (w: VueWrapper) => w.emitted('update:modelValue')?.map((e) => e[0])

describe('StepControl is made of RadioGroup’s dots and two Buttons', () => {
  it('draws Back, the dots, the count and Next, in that order', () => {
    const w = mountSteps()
    const kids = Array.from(w.element.children)
    expect(kids.map((k) => k.className.split(' ')[0])).toEqual([
      'aether-button',
      'aether-radiogroup',
      'aether-step-control__count',
      'aether-button',
    ])
    expect(buttons(w).map((b) => b.textContent?.trim())).toEqual(['Back', 'Next'])
    const group = w.getComponent(RadioGroup)
    expect(group.props('variant')).toBe('dots')
    expect(group.props('wrap')).toBe(false)
    expect(group.attributes('aria-label')).toBe('Step')
    expect(dots(w).map((d) => d.getAttribute('aria-label'))).toEqual(['First', 'Second', 'Third', 'Fourth'])
    expect(dots(w).map((d) => d.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false'])
    expect(count(w).text()).toBe('2 of 4')
  })

  it('requires the dots’ name, as it requires the buttons’ words, so the group is never nameless', () => {
    /* Read from the props as Vue compiled them: a prop with a default or an optional type is not
     * required. RadioGroup's own `ariaLabel` is optional; here nothing else can name the group,
     * since attributes on StepControl land on its wrapper. */
    const compiled = (StepControl as { props?: Record<string, { required?: boolean }> }).props ?? {}
    expect(['ariaLabel', 'backLabel', 'nextLabel'].map((k) => compiled[k]?.required)).toEqual([true, true, true])
  })

  it('draws nothing of its own that its parts draw: no edge, fill, ring or corner in its sheet', () => {
    const sheet = stylesOf('controls/vue/StepControl.vue')
    const drawn = /^(border|background|outline|box-shadow|border-radius)/
    for (const rule of Array.from(sheet.cssRules) as CSSStyleRule[]) {
      expect(Array.from(rule.style).filter((p) => drawn.test(p)), rule.selectorText).toEqual([])
    }
    sheet.ownerNode?.remove()
  })

  it('lets the dots give way in a narrow holder, and keeps the buttons and the count whole', () => {
    const sheet = stylesOf('controls/vue/StepControl.vue')
    const dotsCell = declared(sheet, '.aether-step-control__dots')
    expect(dotsCell['flex']).toBe('1 1 auto')
    expect(dotsCell['min-width']).toBe('0px')
    for (const sel of ['.aether-step-control > .aether-button', '.aether-step-control__count']) {
      // jsdom writes `flex: none` as its longhands
      expect(declared(sheet, sel)['flex'], sel).toBe('0 0 auto')
      expect(declared(sheet, sel)['white-space'], sel).toBe('nowrap')
    }
    expect(declared(stylesOf('controls/vue/RadioGroup.vue'), '.aether-radiogroup--dots')['flex-wrap']).toBe('wrap')
    for (const s of Array.from(document.head.querySelectorAll('style'))) s.remove()
  })
})

describe('StepControl’s presses', () => {
  it('disables Back on the first step and Next on the last, and neither between', () => {
    expect(buttons(mountSteps('a')).map((b) => b.disabled)).toEqual([true, false])
    expect(buttons(mountSteps('b')).map((b) => b.disabled)).toEqual([false, false])
    expect(buttons(mountSteps('d')).map((b) => b.disabled)).toEqual([false, true])
  })

  it('asks for the step before on Back and the step after on Next', async () => {
    const w = mountSteps('b', {}, true)
    buttons(w)[0]!.click()
    buttons(w)[1]!.click()
    await nextTick()
    expect(asked(w)).toEqual(['a', 'c'])
  })

  it('asks for a dot’s step when it is pressed, and moves by the dots’ arrows up to the ends and no further', async () => {
    const w = mountSteps('b', {}, true)
    dots(w)[3]!.click()
    await w.getComponent(RadioGroup).trigger('keydown', { key: 'ArrowLeft' })
    expect(asked(w)).toEqual(['d', 'a'])
    const end = mountSteps('d', {}, true)
    await end.getComponent(RadioGroup).trigger('keydown', { key: 'ArrowRight' })
    expect(asked(end)).toBeUndefined()
  })

  it('moves only when the parent says so', async () => {
    const w = mountSteps('b', {}, true)
    buttons(w)[1]!.click()
    await nextTick()
    expect(count(w).text()).toBe('2 of 4')
    expect(dots(w)[1]!.getAttribute('aria-checked')).toBe('true')
  })

  it('words the count by countLabel, and announces it as it changes', async () => {
    const w = mountSteps('b', { countLabel: (n: number, total: number) => `Step ${n} / ${total}` })
    expect(count(w).text()).toBe('Step 2 / 4')
    expect(count(w).attributes('aria-live')).toBe('polite')
    buttons(w)[1]!.click()
    await nextTick()
    expect(count(w).text()).toBe('Step 3 / 4')
  })

  it('disables Back, every dot and Next when disabled, and asks for nothing', async () => {
    const w = mountSteps('b', { disabled: true })
    expect(buttons(w).map((b) => b.disabled)).toEqual([true, true])
    expect(dots(w).every((d) => d.disabled)).toBe(true)
    dots(w)[0]!.click()
    await w.getComponent(RadioGroup).trigger('keydown', { key: 'ArrowRight' })
    expect(asked(w)).toBeUndefined()
  })
})

describe('StepControl’s keys and focus', () => {
  it('takes no key outside its own focus: it listens on neither the window nor the document', async () => {
    const onWindow = vi.spyOn(window, 'addEventListener')
    const onDocument = vi.spyOn(document, 'addEventListener')
    const w = mountSteps('b')
    for (const key of ['ArrowRight', 'ArrowLeft', 'PageDown', 'Enter']) {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key }))
    }
    await nextTick()
    expect(asked(w)).toBeUndefined()
    expect(onWindow.mock.calls.filter(([type]) => String(type).startsWith('key'))).toEqual([])
    expect(onDocument.mock.calls.filter(([type]) => String(type).startsWith('key'))).toEqual([])
    onWindow.mockRestore()
    onDocument.mockRestore()
  })

  it('puts the focus on the chosen dot when Next disables itself, and leaves it on Next otherwise', async () => {
    const w = mountSteps('c')
    const next = buttons(w)[1]!
    next.focus()
    next.click()
    await nextTick()
    await nextTick()
    expect(next.disabled).toBe(true)
    expect(document.activeElement).toBe(dots(w)[3])

    const mid = mountSteps('b')
    const midNext = buttons(mid)[1]!
    midNext.focus()
    midNext.click()
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(midNext)
  })

  it('puts the focus on the chosen dot when Back disables itself', async () => {
    const w = mountSteps('b')
    const back = buttons(w)[0]!
    back.focus()
    back.click()
    await nextTick()
    await nextTick()
    expect(back.disabled).toBe(true)
    expect(document.activeElement).toBe(dots(w)[0])
  })
})
