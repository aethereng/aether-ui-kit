import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import RadioGroup from '../RadioGroup.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'
import PropertyEditor from '../../../property-editor/vue/PropertyEditor.vue'
import type { RadioOption } from '../../core/types'
import type { FieldDescriptor, FieldValues } from '../../../property-editor/core/types'
import { kitSheet } from '../../../__tests__/kitSheet'

/* These pin what the group SAYS and how it is operated, because neither is visible on screen: it
 * shipped as a bare <div> of <button>s with an `on` class and LOOKED correct the whole time it was
 * announcing three unrelated buttons.
 *
 * They target the standalone control now. They were written against PropertyEditor because that
 * was the only way to reach the group at all, and kept pointing there after RadioGroup was
 * extracted; so the suite was exercising the composition and calling it a test of the control.
 * The composition still gets one check, at the bottom. */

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

  it('arrows SKIP a disabled option', async () => {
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
    const css = kitSheet()
    expect(css).toContain('.aether-radiogroup--joined button.on {')
    expect(css).toMatch(/\.aether-radiogroup--joined button:focus-visible,[^{]*\{[^}]*outline-offset: -2px/)
  })

  it('dims a disabled option in the joined look as the separate look does', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const css = kitSheet()
    const own = readFileSync(resolve(here, '../RadioGroup.vue'), 'utf8')
    const opacityIn = (text: string, selector: string) =>
      text.slice(text.indexOf(selector + ' {')).match(/opacity: ([0-9.]+)/)?.[1]
    const separate = opacityIn(own, '.aether-radiogroup--separate button:disabled')
    expect(separate).toBeDefined()
    expect(opacityIn(css, '.aether-radiogroup--joined button:disabled')).toBe(separate)
  })
})

describe('RadioGroup dots', () => {
  const mountDots = (modelValue: string | null = 'idea', extra: Record<string, unknown> = {}) =>
    mount(RadioGroup, {
      props: { options, modelValue, ariaLabel: 'Kind', variant: 'dots' as const, ...extra },
      attachTo: document.body,
    })

  it('draws a dot per option, named by its label, with no words and no tooltip', () => {
    const w = mountDots()
    expect(w.classes()).toContain('aether-radiogroup--dots')
    const dots = w.findAll('[role="radio"]')
    expect(dots.map((d) => d.attributes('aria-label'))).toEqual(['Fact', 'Idea', 'Risk'])
    expect(dots.map((d) => d.text())).toEqual(['', '', ''])
    expect(dots.some((d) => d.attributes('title') !== undefined)).toBe(false)
    expect(dots.map((d) => d.attributes('aria-checked'))).toEqual(['false', 'true', 'false'])
    w.unmount()
  })

  it('keeps the other looks’ words as their names, with no aria-label', () => {
    const w = mountGroup()
    expect(w.findAll('[role="radio"]').map((d) => d.attributes('aria-label'))).toEqual([undefined, undefined, undefined])
    expect(w.findAll('[role="radio"]').map((d) => d.text())).toEqual(['Fact', 'Idea', 'Risk'])
    w.unmount()
  })

  it('is one tab stop whose arrows select, as the other looks', async () => {
    const w = mountDots()
    expect(w.findAll('[tabindex="0"]').map((d) => d.attributes('aria-label'))).toEqual(['Idea'])
    await w.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('update:modelValue')).toEqual([['risk']])
    w.unmount()
  })

  it('draws off as a ring and on filled, hover only where a pointer hovers, disabled dimmed, focus inside the box', () => {
    const sheet = stylesOf('controls/vue/RadioGroup.vue')
    const off = declared(sheet, '.aether-radiogroup--dots button::before')
    expect(off['border']).toContain('var(--aether-faint)')
    expect(off['background']).toBeUndefined()
    const on = declared(sheet, '.aether-radiogroup--dots button.on::before')
    expect(on['background']).toBe('var(--aether-selected)')
    expect(on['border-color']).toBe('var(--aether-selected)')
    expect(declared(sheet, '.aether-radiogroup--dots button:hover:not(.on):not(:disabled)::before', '(hover: hover)')['border-color']).toBe(
      'var(--aether-ink)',
    )
    expect(declared(sheet, '.aether-radiogroup--dots button:disabled')['opacity']).toBe(
      declared(sheet, '.aether-radiogroup--separate button:disabled')['opacity'],
    )
    const ring = declared(sheet, '.aether-radiogroup--dots button:focus-visible')
    expect(ring['outline']).toBe('2px solid var(--aether-cool)')
    expect(ring['outline-offset']).toBe('-2px')
    sheet.ownerNode?.remove()
  })

  it('gives each dot the kit’s dense touch floor as its box under a coarse pointer', () => {
    const sheet = stylesOf('controls/vue/RadioGroup.vue')
    const box = declared(sheet, '.aether-radiogroup--dots button')
    expect(box['width']).toBe('var(--hit)')
    expect(box['height']).toBe('var(--hit)')
    expect(declared(sheet, '.aether-radiogroup--dots')['--hit'].trim()).toBe('24px')
    expect(declared(sheet, '.aether-radiogroup--dots', '(pointer: coarse)')['--hit'].trim()).toBe('var(--aether-touch-dense)')
    sheet.ownerNode?.remove()
  })

  it('gives each separate button the kit’s dense touch floor under a coarse pointer', () => {
    const sheet = stylesOf('controls/vue/RadioGroup.vue')
    expect(declared(sheet, '.aether-radiogroup--separate button', '(pointer: coarse)')['min-height']).toBe('var(--aether-touch-dense)')
    sheet.ownerNode?.remove()
  })
})

/* The tiles look as jsdom can read it: the parts and the columns. How the tiles draw, are named and are
 * operated in a browser is RadioGroup.tiles.browser.test.ts. */
describe('RadioGroup tiles', () => {
  const lined: RadioOption[] = [
    { value: 'si', label: 'SI', line: 'kN, m' },
    { value: 'us', label: 'US' },
  ]
  const mountTiles = (extra: Record<string, unknown> = {}) =>
    mount(RadioGroup, { props: { options: lined, modelValue: 'si', ariaLabel: 'Units', variant: 'tiles' as const, ...extra }, attachTo: document.body })

  it('draws a title, the line when the option has one, and a mark hidden from a reader', () => {
    const w = mountTiles()
    expect(w.classes()).toContain('aether-radiogroup--tiles')
    const [si, us] = w.findAll('[role="radio"]')
    expect(si!.find('.aether-radiogroup__title').text()).toBe('SI')
    expect(si!.find('.aether-radiogroup__line').text()).toBe('kN, m')
    expect(si!.element.textContent).toBe('SI kN, m')
    expect(us!.find('.aether-radiogroup__line').exists()).toBe(false)
    expect(us!.element.textContent).toBe('US')
    expect(w.findAll('.aether-radiogroup__mark').map((m) => m.attributes('aria-hidden'))).toEqual(['true', 'true'])
    expect(w.findAll('[role="radio"]').map((b) => b.attributes('aria-label'))).toEqual([undefined, undefined])
    w.unmount()
  })

  it('takes a column per option, or the count `columns` gives', () => {
    const w = mountTiles()
    expect(w.classes()).toContain('aether-radiogroup--grid')
    expect((w.element as HTMLElement).style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))')
    w.unmount()
    const one = mountTiles({ columns: 1 })
    expect((one.element as HTMLElement).style.gridTemplateColumns).toBe('repeat(1, minmax(0, 1fr))')
    one.unmount()
  })

  it('leaves the line out of every other look', () => {
    const w = mount(RadioGroup, { props: { options: lined, modelValue: 'si', ariaLabel: 'Units' }, attachTo: document.body })
    expect(w.findAll('[role="radio"]').map((b) => b.text())).toEqual(['SI', 'US'])
    expect(w.find('.aether-radiogroup__line').exists()).toBe(false)
    expect(w.classes()).not.toContain('aether-radiogroup--grid')
    w.unmount()
  })
})

describe('RadioGroup tiles with drawings', () => {
  const shapes: RadioOption[] = [
    { value: 'beam', label: 'Beam', icon: 'M1 1' },
    { value: 'frame', label: 'Frame' },
  ]
  const mountFigures = (options: RadioOption[], slots = {}) =>
    mount(RadioGroup, { props: { options, modelValue: 'frame', ariaLabel: 'Start from', variant: 'tiles' as const }, slots, attachTo: document.body })

  it('draws an icon above the label, a drawing box on every tile, hidden from a reader, and no mark', () => {
    const w = mountFigures(shapes)
    expect(w.classes()).toContain('aether-radiogroup--figures')
    const tiles = w.findAll('button')
    expect(tiles.map((b) => b.element.firstElementChild?.className)).toEqual(['aether-radiogroup__drawing', 'aether-radiogroup__drawing'])
    expect(tiles[0]!.find('.aether-radiogroup__drawing svg path').attributes('d')).toBe('M1 1')
    expect(tiles[0]!.find('.aether-radiogroup__drawing').attributes('aria-hidden')).toBe('true')
    expect(w.find('.aether-radiogroup__mark').exists()).toBe(false)
    expect(tiles.map((b) => b.text())).toEqual(['Beam', 'Frame'])
    w.unmount()
  })

  it('hands the slot each option without an icon and whether it is chosen', () => {
    const w = mountFigures(shapes, { drawing: ({ option, checked }: { option: RadioOption; checked: boolean }) => h('svg', { 'data-drew': `${option.value} ${checked}` }) })
    expect(w.findAll('[data-drew]').map((s) => s.attributes('data-drew'))).toEqual(['frame true'])
    w.unmount()
  })

  it('leaves tiles with no icon and no slot as they were: a mark, and no drawing box', () => {
    const w = mountFigures(shapes.map((s) => ({ ...s, icon: undefined })))
    expect(w.classes()).not.toContain('aether-radiogroup--figures')
    expect(w.find('.aether-radiogroup__drawing').exists()).toBe(false)
    expect(w.findAll('.aether-radiogroup__mark')).toHaveLength(2)
    w.unmount()
  })

  it('keeps the arrows moving the choice from tile to tile', async () => {
    const w = mountFigures(shapes)
    await w.find('[role="radiogroup"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.emitted('update:modelValue')).toEqual([['beam']])
    w.unmount()
  })
})

describe('RadioGroup compact tiles', () => {
  const kinds: RadioOption[] = [
    { value: 'i', label: 'I section', icon: 'M1 1' },
    { value: 'rect', label: 'Rectangle', icon: 'M2 2', hint: 'solid' },
    { value: 'circle', label: 'Circle', icon: 'M3 3' },
  ]
  const mountCompact = (options: RadioOption[] = kinds, more = {}) =>
    mount(RadioGroup, { props: { options, modelValue: 'rect', ariaLabel: 'Section', variant: 'tiles' as const, size: 'compact' as const, ...more }, attachTo: document.body })

  it('draws each option its icon alone: no words, no line and no mark, the label its accessible name', () => {
    const w = mountCompact(kinds.map((k) => ({ ...k, line: 'a line' })))
    expect(w.classes()).toEqual(expect.arrayContaining(['aether-radiogroup--tiles', 'aether-radiogroup--compact', 'aether-radiogroup--figures']))
    const buttons = w.findAll('[role="radio"]')
    expect(buttons.map((b) => b.attributes('aria-label'))).toEqual(['I section', 'Rectangle', 'Circle'])
    expect(buttons.map((b) => b.text())).toEqual(['', '', ''])
    expect(buttons.map((b) => b.find('.aether-radiogroup__drawing path').attributes('d'))).toEqual(['M1 1', 'M2 2', 'M3 3'])
    expect(w.find('.aether-radiogroup__title').exists() || w.find('.aether-radiogroup__line').exists() || w.find('.aether-radiogroup__mark').exists()).toBe(false)
    w.unmount()
  })

  it('names each option in its Tooltip, its hint after its name', () => {
    const w = mountCompact()
    expect(w.findAll('[role="tooltip"]').map((t) => t.text())).toEqual(['I section', 'Rectangle: solid', 'Circle'])
    w.unmount()
  })

  it('is a row, not a grid, unless columns asks for one', () => {
    expect(mountCompact().attributes('style')).toBeUndefined()
    const grid = mountCompact(kinds, { columns: 2 })
    expect(grid.classes()).toContain('aether-radiogroup--grid')
    expect(grid.attributes('style')).toContain('repeat(2, minmax(0, 1fr))')
  })

  it('shows the label of an option with no drawing, and keeps the other looks as they were', () => {
    const w = mountCompact(kinds.map((k) => ({ ...k, icon: undefined })))
    expect(w.findAll('[role="radio"]').map((b) => b.text())).toEqual(['I section', 'Rectangle', 'Circle'])
    const tiles = mount(RadioGroup, { props: { options: kinds, modelValue: 'rect', variant: 'tiles' as const } })
    expect(tiles.classes()).not.toContain('aether-radiogroup--compact')
    expect(tiles.findAll('[role="radio"]').map((b) => [b.attributes('aria-label'), b.text()])).toEqual([[undefined, 'I section'], [undefined, 'Rectangle'], [undefined, 'Circle']])
    expect(mount(RadioGroup, { props: { options: kinds, modelValue: 'rect', variant: 'joined' as const, size: 'compact' as const } }).classes()).not.toContain('aether-radiogroup--compact')
    w.unmount()
  })

  it('keeps one tab stop, and the arrows, Home and End moving the choice', async () => {
    const w = mountCompact()
    expect(w.findAll('[role="radio"]').map((b) => b.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    const group = w.find('[role="radiogroup"]')
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) await group.trigger('keydown', { key })
    expect(w.emitted('update:modelValue')).toEqual([['circle'], ['i'], ['i'], ['circle']])
    w.unmount()
  })

  it('declares its squares at the tool size, its icons at the tool icon size, and its ring inside the gap', () => {
    const sheet = stylesOf('controls/vue/RadioGroup.vue')
    expect(declared(sheet, '.aether-radiogroup--compact').gap).toBe('4px')
    expect(declared(sheet, '.aether-radiogroup--compact.aether-radiogroup--figures button').width).toBe('var(--aether-button-height-tool)')
    expect(declared(sheet, '.aether-radiogroup--compact button').height).toBe('var(--aether-button-height-tool)')
    expect(declared(sheet, '.aether-radiogroup--compact .aether-radiogroup__drawing')['font-size']).toBe('var(--aether-icon-size-tool)')
    expect(declared(sheet, '.aether-radiogroup--compact button:focus-visible')['outline-offset']).toBe('1px')
  })
})

describe('RadioGroup wrap', () => {
  it('wraps by default, at both ends', async () => {
    const last = mountGroup('risk')
    await last.trigger('keydown', { key: 'ArrowRight' })
    expect(picked(last)).toEqual(['fact'])
    last.unmount()
    const first = mountGroup('fact')
    await first.trigger('keydown', { key: 'ArrowLeft' })
    expect(picked(first)).toEqual(['risk'])
    first.unmount()
  })

  it('stops at both ends with wrap false: the key is used and nothing is emitted', async () => {
    for (const [at, key] of [
      ['risk', 'ArrowRight'],
      ['risk', 'ArrowDown'],
      ['fact', 'ArrowLeft'],
      ['fact', 'ArrowUp'],
    ] as const) {
      const w = mount(RadioGroup, { props: { options, modelValue: at, ariaLabel: 'Kind', wrap: false }, attachTo: document.body })
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      w.element.dispatchEvent(e)
      await nextTick()
      expect(w.emitted('update:modelValue'), `${at} ${key}`).toBeUndefined()
      expect(e.defaultPrevented, `${at} ${key}`).toBe(true)
      w.unmount()
    }
  })

  it('still moves inside the ends, and Home and End still reach them, with wrap false', async () => {
    const w = mount(RadioGroup, { props: { options, modelValue: 'idea', ariaLabel: 'Kind', wrap: false }, attachTo: document.body })
    await w.trigger('keydown', { key: 'ArrowRight' })
    await w.trigger('keydown', { key: 'ArrowLeft' })
    await w.trigger('keydown', { key: 'Home' })
    await w.trigger('keydown', { key: 'End' })
    expect(w.emitted('update:modelValue')).toEqual([['risk'], ['fact'], ['fact'], ['risk']])
    w.unmount()
  })
})

describe('PropertyEditor composes it', () => {
  /* One case: the form dispatches an enum/buttons field to this control and wires the value back
   * through the engine. Everything about how the group behaves is above. */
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
