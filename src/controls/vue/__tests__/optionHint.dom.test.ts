import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Chip from '../Chip.vue'
import RadioGroup from '../RadioGroup.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

/* An option's `hint` (Chip, RadioGroup) stands it in the kit's Tooltip, and an option without one
 * renders as it did before hints existed: the negative arm below, since a wrapper on every option would
 * move every caller's selectors. RadioGroup's `columns` lays the separate look in a grid. */

describe('Chip: a hint per option', () => {
  const options = [
    { value: 'warn', label: 'warnings', count: 3, hint: 'Three members carry a warning' },
    { value: 'info', label: 'notes', count: 1 },
  ]

  it('stands a chip with a hint in the Tooltip, its words the hint', () => {
    const w = mount(Chip, { props: { options, modelValue: new Set<string>() } })
    const anchors = w.findAll('.aether-tooltip__anchor')
    expect(anchors).toHaveLength(1)
    expect(anchors[0]!.find('button.aether-chip').text()).toContain('warnings')
    expect(anchors[0]!.find('[role="tooltip"]').text()).toBe('Three members carry a warning')
    w.unmount()
  })

  it('leaves a chip without a hint a direct child of the group, as before', () => {
    const w = mount(Chip, { props: { options, modelValue: new Set<string>() } })
    const direct = Array.from(w.find('.aether-chips').element.children).filter(
      (c) => c.tagName === 'BUTTON',
    )
    expect(direct.map((b) => b.textContent?.trim())).toEqual(['notes1'])
    w.unmount()
  })

  it('still toggles and still says which chip is on, inside the Tooltip', async () => {
    const w = mount(Chip, { props: { options, modelValue: new Set(['warn']) } })
    const hinted = w.find('.aether-tooltip__anchor button')
    expect(hinted.attributes('aria-pressed')).toBe('true')
    await hinted.trigger('click')
    expect(w.emitted('toggle')?.[0]).toEqual(['warn'])
    w.unmount()
  })

  it("opens the tip where `hintPlacement` says, 'top' by default", () => {
    const top = mount(Chip, { props: { options, modelValue: 'info' } })
    expect(top.find('[role="tooltip"]').classes()).toContain('aether-tooltip--top')
    top.unmount()
    const left = mount(Chip, {
      props: { options, modelValue: 'info', variant: 'row', hintPlacement: 'left' },
    })
    expect(left.find('[role="tooltip"]').classes()).toContain('aether-tooltip--left')
    left.unmount()
  })
})

describe('RadioGroup: a hint per option', () => {
  const options = [
    { value: '1', label: '1', hint: 'Bottom left' },
    { value: '2', label: '2', hint: 'Bottom centre' },
    { value: '3', label: '3' },
  ]

  it('stands a hinted option in the Tooltip and keeps it a radio', () => {
    const w = mount(RadioGroup, { props: { options, modelValue: '2' } })
    const anchors = w.findAll('.aether-tooltip__anchor')
    expect(anchors).toHaveLength(2)
    expect(anchors[1]!.find('[role="tooltip"]').text()).toBe('Bottom centre')
    const radio = anchors[1]!.find('button')
    expect(radio.attributes('role')).toBe('radio')
    expect(radio.attributes('aria-checked')).toBe('true')
    const bare = Array.from(w.find('[role="radiogroup"]').element.children).filter(
      (c) => c.tagName === 'BUTTON',
    )
    expect(bare.map((b) => b.getAttribute('data-rv'))).toEqual(['3'])
    w.unmount()
  })

  it('moves the choice and the focus by arrow across hinted and bare options alike', async () => {
    // The caller accepts every option, as v-model does.
    const w = mount(RadioGroup, {
      props: {
        options,
        modelValue: '2',
        'onUpdate:modelValue': (v: string) => {
          void w.setProps({ modelValue: v })
        },
      },
      attachTo: document.body,
    })
    const group = w.find('[role="radiogroup"]')
    await group.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['3'])
    expect(document.activeElement?.getAttribute('data-rv'), 'hinted to bare').toBe('3')
    await group.trigger('keydown', { key: 'Home' })
    await nextTick()
    expect(document.activeElement?.getAttribute('data-rv'), 'bare to hinted').toBe('1')
    w.unmount()
  })

  it('keeps one tab stop with hints in place', () => {
    const w = mount(RadioGroup, { props: { options, modelValue: '1' } })
    const stops = w.findAll('button[role="radio"]').filter((b) => b.attributes('tabindex') === '0')
    expect(stops.map((b) => b.attributes('data-rv'))).toEqual(['1'])
    w.unmount()
  })
})

describe('RadioGroup: columns', () => {
  const nine = ['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((v) => ({ value: v, label: v }))

  it('lays the separate look in a grid of that many columns', () => {
    const w = mount(RadioGroup, { props: { options: nine, modelValue: '5', columns: 3 } })
    const group = w.find('[role="radiogroup"]')
    expect(group.classes()).toContain('aether-radiogroup--grid')
    expect((group.element as HTMLElement).style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))')
    w.unmount()
  })

  it('draws no grid for the joined strip, the dots, a count below one, or no count', () => {
    for (const props of [
      { variant: 'joined' as const, columns: 3 },
      { variant: 'dots' as const, columns: 3 },
      { columns: 0 },
      {},
    ]) {
      const w = mount(RadioGroup, { props: { options: nine, modelValue: '5', ...props } })
      const group = w.find('[role="radiogroup"]')
      expect(group.classes(), JSON.stringify(props)).not.toContain('aether-radiogroup--grid')
      expect(group.attributes('style'), JSON.stringify(props)).toBeUndefined()
      w.unmount()
    }
  })

  it('states the grid in its rules, the count of columns being the inline style above', () => {
    const rule = declared(
      stylesOf('controls/vue/RadioGroup.vue'),
      '.aether-radiogroup--separate.aether-radiogroup--grid',
    )
    expect(rule.display).toBe('grid')
  })
})

describe('the joined strip ends its separators at the last segment, hinted or not', () => {
  it('lists both forms of the last segment in the rule that clears its separator', () => {
    const el = document.createElement('style')
    el.textContent = readFileSync(resolve(__dirname, '../../../styles/ui-kit.css'), 'utf8')
    document.head.append(el)
    expect(
      declared(el.sheet!, '.aether-radiogroup--joined > button:last-child')['border-right'],
    ).toMatch(/^0/)
    expect(
      declared(el.sheet!, '.aether-radiogroup--joined > :last-child > button')['border-right'],
    ).toMatch(/^0/)
  })
})
