import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import Player from '../Player.vue'
import ChatPanel from '../ChatPanel.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

/* Player and ChatPanel take a `disabled` prop. Disabled reads as the kit's other
 * disabled controls do (dimmed by the one opacity Switch declares), cannot be focused, and sends nothing.
 *
 * "Cannot be focused" is asserted of EVERY input, button and textarea the component draws, found by what
 * they are (an input, a button, a textarea) and no list typed here names them, so a control added later without
 * the attribute fails. A live one
 * is read the same way, so the assertion cannot be met by a component that disables everything always.
 * disabled.dom.test.ts pins the opacity against Switch's own sheet. */

afterEach(() => {
  document.body.innerHTML = ''
})

const FORM_PARTS = 'input, button, textarea, select'
const partsOf = (w: VueWrapper): HTMLElement[] => Array.from(w.element.querySelectorAll<HTMLElement>(FORM_PARTS))
const reference = parseFloat(declared(stylesOf('controls/vue/Switch.vue'), '.aether-switch:disabled')['opacity']!)

function opacityOf(el: Element): number {
  const raw = getComputedStyle(el).opacity
  return raw === '' ? 1 : parseFloat(raw)
}

describe('Player: disabled', () => {
  stylesOf('controls/vue/Player.vue')
  const base = { current: 5, duration: 20, playing: false }

  it.each([
    ['cycle', 'play'],
    ['presets', 'play'],
    ['cycle', 'precompute'],
  ] as const)('disables every control with speedMode %s in phase %s, and a live one disables none', (speedMode, phase) => {
    const live = mount(Player, { props: { ...base, speedMode, phase }, attachTo: document.body })
    const off = mount(Player, { props: { ...base, speedMode, phase, disabled: true }, attachTo: document.body })
    expect(partsOf(live).length, 'precondition: it draws controls').toBeGreaterThan(0)
    expect(partsOf(live).filter((p) => p.matches(':disabled'))).toEqual([])
    expect(partsOf(off).filter((p) => !p.matches(':disabled'))).toEqual([])
    expect(partsOf(off).length).toBe(partsOf(live).length)
  })

  it('is dimmed once, as the other disabled controls are, and a live one is not', () => {
    const live = mount(Player, { props: base, attachTo: document.body })
    const off = mount(Player, { props: { ...base, disabled: true }, attachTo: document.body })
    expect(opacityOf(live.element)).toBe(1)
    expect(opacityOf(off.element)).toBe(reference)
    for (const part of partsOf(off)) expect(opacityOf(part), 'a control inside the dimmed bar is not dimmed again').toBe(1)
  })

  it('cannot be focused, and sends nothing from its buttons', () => {
    const off = mount(Player, { props: { ...base, disabled: true }, attachTo: document.body })
    for (const part of partsOf(off)) {
      part.focus()
      expect(document.activeElement, part.className).not.toBe(part)
      part.click()
    }
    expect(Object.keys(off.emitted())).toEqual([])
  })

  it('still ends a drag it was in when it turns disabled, so the caller is not left paused', async () => {
    const w = mount(Player, { props: { ...base, playing: true }, attachTo: document.body })
    await w.get('input[type="range"]').trigger('pointerdown')
    expect(w.emitted('scrub-start'), 'precondition: the drag began').toHaveLength(1)
    await w.setProps({ disabled: true })
    window.dispatchEvent(new Event('pointerup'))
    expect(w.emitted('scrub-end')).toHaveLength(1)
  })
})

describe('ChatPanel: disabled', () => {
  stylesOf('controls/vue/ChatPanel.vue')
  const mountPanel = (disabled: boolean) =>
    mount(ChatPanel, { props: { messages: [{ role: 'you', text: 'hello' }], modelValue: 'draft', disabled }, attachTo: document.body })

  it('disables the compose box and the three buttons, and a live one disables none', () => {
    const live = mountPanel(false)
    const off = mountPanel(true)
    expect(partsOf(live).length, 'precondition: a box and three buttons').toBe(4)
    expect(partsOf(live).filter((p) => p.matches(':disabled'))).toEqual([])
    expect(partsOf(off).filter((p) => !p.matches(':disabled'))).toEqual([])
  })

  it('dims the compose box as the other disabled controls are, and a live one is not dimmed', () => {
    const live = mountPanel(false)
    const off = mountPanel(true)
    expect(opacityOf(live.get('textarea').element)).toBe(1)
    expect(opacityOf(off.get('textarea').element)).toBe(reference)
    expect(opacityOf(off.element), 'the log is left readable and is not dimmed').toBe(1)
  })

  it('cannot be focused, and sends nothing from its buttons', () => {
    const off = mountPanel(true)
    for (const part of partsOf(off)) {
      part.focus()
      expect(document.activeElement, part.tagName).not.toBe(part)
      part.click()
    }
    expect(off.emitted('queue')).toBeUndefined()
    expect(off.emitted('send')).toBeUndefined()
    expect(off.emitted('apply-reply')).toBeUndefined()
  })

  it('sends from its buttons when live, which is what the disabled one is compared against', () => {
    const live = mountPanel(false)
    partsOf(live)
      .filter((p) => p.tagName === 'BUTTON')
      .forEach((b) => b.click())
    expect(live.emitted('queue')).toHaveLength(1)
    expect(live.emitted('send')).toHaveLength(1)
    expect(live.emitted('apply-reply')).toHaveLength(1)
  })
})
