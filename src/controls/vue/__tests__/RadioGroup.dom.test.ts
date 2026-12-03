import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import RadioGroup from '../RadioGroup.vue'
import PropertyEditor from '../../../property-editor/vue/PropertyEditor.vue'
import type { RadioOption } from '../../core/types'
import type { FieldDescriptor, FieldValues } from '../../../property-editor/core/types'

/* These pin what the group SAYS and how it is operated, because neither is visible on screen: it
 * shipped as a bare <div> of <button>s with an `on` class and LOOKED correct the whole time it was
 * announcing three unrelated buttons.
 *
 * They target the standalone control now. They were written against PropertyEditor because that
 * was the only way to reach the group at all, and kept pointing there after RadioGroup was
 * extracted; so the suite was exercising the composition and calling it a test of the control.
 * The composition still gets a check at the bottom; it is one case, not the subject. */

const options: RadioOption[] = [
  { value: 'fact', label: 'Fact' },
  { value: 'idea', label: 'Idea' },
  { value: 'risk', label: 'Risk' },
]

const mountGroup = (modelValue = 'idea', opts: RadioOption[] = options) =>
  mount(RadioGroup, { props: { options: opts, modelValue, ariaLabel: 'Kind' }, attachTo: document.body })

const picked = (w: ReturnType<typeof mountGroup>) => w.emitted('update:modelValue')?.[0]

describe('RadioGroup after a click the caller refuses or accepts', () => {
  /* The options draw from the prop alone, with no native state to flip, so a refusal needs no repair.
   * What is pinned is that it stays so. */
  const chosen = (w: ReturnType<typeof mountGroup>) =>
    w
      .findAll('[role="radio"]')
      .filter((b) => b.attributes('aria-checked') === 'true')
      .map((b) => b.text())

  it('keeps the chosen option and the focus when the caller refuses', async () => {
    const w = mountGroup('idea')
    const buttons = w.findAll('[role="radio"]')
    const risk = buttons[2]!
    ;(risk.element as HTMLElement).focus()
    await risk.trigger('click')
    expect(picked(w)).toEqual(['risk'])
    expect(chosen(w)).toEqual(['Idea'])
    expect(document.activeElement).toBe(risk.element)
    w.unmount()
  })

  it('chooses the clicked option, keeping the focus, when the caller accepts', async () => {
    const w = mountGroup('idea')
    const risk = w.findAll('[role="radio"]')[2]!
    ;(risk.element as HTMLElement).focus()
    await risk.trigger('click')
    await w.setProps({ modelValue: 'risk' })
    expect(chosen(w)).toEqual(['Risk'])
    expect(document.activeElement).toBe(risk.element)
    w.unmount()
  })
})

describe('RadioGroup arrows, where the caller refuses or accepts the option they land on', () => {
  const buttons = (w: ReturnType<typeof mountGroup>) => w.findAll('[role="radio"]').map((b) => b.element as HTMLElement)

  it('puts the focus back on the checked option when the caller refuses', async () => {
    const w = mountGroup('idea')
    const [fact, idea, risk] = buttons(w)
    idea!.focus()
    await w.findAll('[role="radio"]')[1]!.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(picked(w)).toEqual(['risk'])
    expect(w.findAll('[role="radio"]')[1]!.attributes('aria-checked')).toBe('true')
    expect(document.activeElement).toBe(idea)
    expect(document.activeElement).not.toBe(risk)
    expect(document.activeElement).not.toBe(fact)
    w.unmount()
  })

  it('puts the focus on the option the caller accepted', async () => {
    const w = mount(RadioGroup, {
      props: {
        options,
        modelValue: 'idea',
        ariaLabel: 'Kind',
        'onUpdate:modelValue': (v: string) => {
          void w.setProps({ modelValue: v })
        },
      },
      attachTo: document.body,
    })
    const [, idea, risk] = buttons(w)
    idea!.focus()
    await w.findAll('[role="radio"]')[1]!.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(w.findAll('[role="radio"]')[2]!.attributes('aria-checked')).toBe('true')
    expect(document.activeElement).toBe(risk)
    w.unmount()
  })

  it('puts the focus on the option the arrow landed on when nothing is checked', async () => {
    const w = mountGroup('')
    const [fact, , risk] = buttons(w)
    risk!.focus()
    await w.findAll('[role="radio"]')[2]!.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(picked(w)).toEqual(['fact'])
    expect(document.activeElement).toBe(fact)
    w.unmount()
  })
})

describe('RadioGroup says what it is', () => {
  it('announces itself as a radiogroup, and names itself', () => {
    const w = mountGroup()
    expect(w.attributes('role')).toBe('radiogroup')
    expect(w.attributes('aria-label')).toBe('Kind')
    expect(w.findAll('[role="radio"]')).toHaveLength(3)
    w.unmount()
  })

  it('says WHICH option is chosen, not merely styles it', () => {
    /* `class="on"` is invisible to assistive tech. Without aria-checked a screen reader reads three
     * buttons and never says one of three is selected. */
    const w = mountGroup()
    const checked = w.findAll('[role="radio"]').filter((b) => b.attributes('aria-checked') === 'true')
    expect(checked).toHaveLength(1)
    expect(checked[0]!.text()).toBe('Idea')
    w.unmount()
  })

  it('is ONE tab stop, not one per option', () => {
    // The defect a keyboard user actually felt: three stops through a single control.
    const w = mountGroup()
    const tabbable = w.findAll('[role="radio"]').filter((b) => b.attributes('tabindex') === '0')
    expect(tabbable).toHaveLength(1)
    expect(tabbable[0]!.text()).toBe('Idea')
    w.unmount()
  })

  it('stays reachable when nothing is chosen yet', () => {
    /* With no match there is no checked option to carry tabindex 0, and a group nobody can tab into
     * is worse than one that starts at the top. */
    const w = mountGroup('')
    const tabbable = w.findAll('[role="radio"]').filter((b) => b.attributes('tabindex') === '0')
    expect(tabbable).toHaveLength(1)
    expect(tabbable[0]!.text()).toBe('Fact')
    w.unmount()
  })
})

describe('RadioGroup keyboard: arrows move AND select', () => {
  it('emits on arrow, which is the radio pattern', async () => {
    /* Different from the menu's model, where movement and commit are separate: in a radiogroup the
     * focused option IS the chosen one, so arrowing emits. */
    const w = mountGroup()
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(picked(w)).toEqual(['risk'])
    w.unmount()
  })

  it('wraps in both directions', async () => {
    const w = mountGroup('risk')
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(picked(w)).toEqual(['fact'])
    w.unmount()

    const w2 = mountGroup('fact')
    await w2.trigger('keydown', { key: 'ArrowLeft' })
    expect(picked(w2)).toEqual(['risk'])
    w2.unmount()
  })

  it('Home and End reach the ends', async () => {
    const w = mountGroup()
    await w.trigger('keydown', { key: 'End' })
    expect(picked(w)).toEqual(['risk'])
    w.unmount()

    const w2 = mountGroup()
    await w2.trigger('keydown', { key: 'Home' })
    expect(picked(w2)).toEqual(['fact'])
    w2.unmount()
  })

  it('ignores keys it has no opinion about, so the page still scrolls', async () => {
    const w = mountGroup()
    await w.trigger('keydown', { key: 'PageDown' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })

  it('recovers when the stored value matches no option', async () => {
    // ArrowRight from "not found" (-1) must land on the first option rather than index 0 twice.
    const w = mountGroup('gone')
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(picked(w)).toEqual(['fact'])
    w.unmount()
  })
})

describe('RadioGroup and disabled options', () => {
  const withDisabled: RadioOption[] = [
    { value: 'fact', label: 'Fact' },
    { value: 'idea', label: 'Idea', disabled: true },
    { value: 'risk', label: 'Risk' },
  ]

  it('arrows SKIP a disabled option rather than landing on it', async () => {
    /* Focus must never park on something that refuses to be chosen: the user would arrow onto it
     * and nothing would happen. */
    const w = mountGroup('fact', withDisabled)
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(picked(w)).toEqual(['risk'])
    w.unmount()
  })

  it('End lands on the last ENABLED option', async () => {
    const w = mountGroup('fact', [...withDisabled, { value: 'x', label: 'X', disabled: true }])
    await w.trigger('keydown', { key: 'End' })
    expect(picked(w)).toEqual(['risk'])
    w.unmount()
  })

  it('does not emit when a disabled option is clicked', async () => {
    const w = mountGroup('fact', withDisabled)
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })

  it('emits nothing at all when every option is disabled', async () => {
    const w = mountGroup('a', [{ value: 'a', label: 'A', disabled: true }])
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })
})

describe('RadioGroup is controlled, and emits once', () => {
  it('does not re-emit when the already-chosen option is clicked', async () => {
    const w = mountGroup('idea')
    await w.findAll('[role="radio"]')[1]!.trigger('click')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })

  it('does not move on its own; the prop decides', async () => {
    const w = mountGroup('fact')
    await w.trigger('keydown', { key: 'ArrowRight' })
    // it asked to change, but nothing wrote back, so it must still show `fact`
    expect(w.findAll('[role="radio"]')[0]!.attributes('aria-checked')).toBe('true')
    await w.setProps({ modelValue: 'risk' })
    expect(w.findAll('[role="radio"]')[2]!.attributes('aria-checked')).toBe('true')
    w.unmount()
  })

  it('emits ONE event', async () => {
    /* Pinned so a second, redundant emit cannot be added back for symmetry with something else.
     * A second part for the same job carried one for a while; this is the shape the kit settled on. */
    const w = mountGroup()
    await w.trigger('keydown', { key: 'End' })
    expect(w.emitted('update:modelValue')).toHaveLength(1)
    expect(w.emitted('change')).toBeUndefined()
    w.unmount()
  })
})

describe('RadioGroup with nothing chosen', () => {
  /* A preset picker over continuous state shows "none of these" as null. Nothing may be drawn or
   * announced as chosen then, and a choice made from there is a real value. */
  const mountNone = () =>
    mount(RadioGroup, { props: { options, modelValue: null, ariaLabel: 'Kind' }, attachTo: document.body })

  it('marks no option chosen, in the class and in what it announces', () => {
    const w = mountNone()
    expect(w.findAll('button.on')).toHaveLength(0)
    expect(w.findAll('[aria-checked="true"]')).toHaveLength(0)
    expect(w.findAll('button')).toHaveLength(3)
    w.unmount()
  })

  it('a click from nothing chosen emits that option, never null', async () => {
    const w = mountNone()
    await w.findAll('button')[2]!.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['risk']])
    w.unmount()
  })

  it('an arrow from nothing chosen lands on the first option', async () => {
    const w = mountNone()
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('update:modelValue')).toEqual([['fact']])
    w.unmount()
  })
})

describe('RadioGroup looks', () => {
  it('draws the separate look unless asked for another', () => {
    const w = mountGroup()
    expect(w.classes()).toContain('aether-radiogroup--separate')
    expect(w.classes()).not.toContain('aether-radiogroup--joined')
    w.unmount()
  })

  it('draws the joined look with the same roles, keys and single tab stop', async () => {
    const w = mount(RadioGroup, {
      props: { options, modelValue: 'idea', ariaLabel: 'Kind', variant: 'joined' },
      attachTo: document.body,
    })
    expect(w.classes()).toContain('aether-radiogroup--joined')
    expect(w.classes()).not.toContain('aether-radiogroup--separate')
    expect(w.attributes('role')).toBe('radiogroup')
    expect(w.findAll('[role="radio"]')).toHaveLength(3)
    expect(w.findAll('[tabindex="0"]')).toHaveLength(1)
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('update:modelValue')).toEqual([['risk']])
    w.unmount()
  })

  it('the joined look is in the shared sheet, with an inset focus ring', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../../styles/ui-kit.css'), 'utf8')
    expect(css).toContain('.aether-radiogroup--joined button.on {')
    expect(css).toMatch(/\.aether-radiogroup--joined button:focus-visible,[^{]*\{[^}]*outline-offset: -2px/)
  })

  it('dims a disabled option in the joined look as the separate look does', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const css = readFileSync(resolve(here, '../../../styles/ui-kit.css'), 'utf8')
    const own = readFileSync(resolve(here, '../RadioGroup.vue'), 'utf8')
    const opacityIn = (text: string, selector: string) =>
      text.slice(text.indexOf(selector + ' {')).match(/opacity: ([0-9.]+)/)?.[1]
    const separate = opacityIn(own, '.aether-radiogroup--separate button:disabled')
    expect(separate).toBeDefined()
    expect(opacityIn(css, '.aether-radiogroup--joined button:disabled')).toBe(separate)
  })
})

describe('PropertyEditor composes it', () => {
  /* One case, not the subject: the form dispatches an enum/buttons field to this control and wires
   * the value back through the engine. Everything about how the group behaves is above. */
  const fields: FieldDescriptor[] = [
    { key: 'kind', type: 'enum', label: 'Kind', variant: 'buttons', options },
  ]
  const values: FieldValues = { kind: 'idea' }

  it('renders the control, named by the field label, and commits through the engine', async () => {
    const w = mount(PropertyEditor, { props: { fields, modelValue: values }, attachTo: document.body })
    const group = w.get('.aether-radiogroup')
    expect(group.attributes('role')).toBe('radiogroup')
    expect(group.attributes('aria-label')).toBe('Kind')

    await group.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('change')![0]).toEqual(['kind', 'risk'])
    w.unmount()
  })
})
