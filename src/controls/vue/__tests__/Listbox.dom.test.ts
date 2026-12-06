import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Listbox from '../Listbox.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'
import type { SelectGroup, SelectOption } from '../../core/types'

/* What the list says and how it is operated, neither of which shows on screen: the roles and the
 * chosen state a screen reader reads, one stop in the tab order, and the arrows moving the focus
 * without choosing, which is the reason this part exists beside RadioGroup. */

const flat: SelectOption[] = [
  { value: 'auto', label: 'Automatic', subtitle: 'from the member type' },
]
const groups: SelectGroup[] = [
  {
    label: 'IPE',
    options: [
      { value: 'IPE 200', label: 'IPE 200' },
      { value: 'IPE 240', label: 'IPE 240', disabled: true },
      { value: 'IPE 300', label: 'IPE 300' },
    ],
  },
  { label: 'HEA', options: [{ value: 'HEA 200', label: 'HEA 200' }] },
]

const mountList = (modelValue: string | null = 'IPE 200', props: Record<string, unknown> = {}) =>
  mount(Listbox, {
    props: { modelValue, options: flat, groups, ariaLabel: 'Sections', ...props },
    attachTo: document.body,
  })

const rows = (w: ReturnType<typeof mountList>) => w.findAll('[role="option"]')
const row = (w: ReturnType<typeof mountList>, value: string) => rows(w).find((r) => r.attributes('data-lv') === value)!
const chosen = (w: ReturnType<typeof mountList>) => w.emitted('update:modelValue')?.map((e) => e[0]) ?? []
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.lv

async function key(w: ReturnType<typeof mountList>, k: string) {
  await w.find('[role="listbox"]').trigger('keydown', { key: k })
  await nextTick()
}

describe('Listbox: what it says', () => {
  it('is a named listbox of options, the chosen one selected and no other', () => {
    const w = mountList('IPE 300')
    const box = w.find('[role="listbox"]')
    expect(box.attributes('aria-label')).toBe('Sections')
    expect(rows(w).map((r) => r.attributes('data-lv'))).toEqual(['auto', 'IPE 200', 'IPE 240', 'IPE 300', 'HEA 200'])
    expect(rows(w).filter((r) => r.attributes('aria-selected') === 'true').map((r) => r.attributes('data-lv'))).toEqual(['IPE 300'])
    expect(rows(w).filter((r) => r.attributes('aria-selected') === 'false')).toHaveLength(4)
    w.unmount()
  })

  it('names each group by its heading, and leaves the flat options out of any group', () => {
    const w = mountList()
    const named = w.findAll('[role="group"]').map((g) => {
      const head = document.getElementById(g.attributes('aria-labelledby')!)
      return [head?.textContent?.trim(), g.findAll('[role="option"]').length]
    })
    expect(named).toEqual([
      ['IPE', 3],
      ['HEA', 1],
    ])
    expect(row(w, 'auto').element.closest('[role="group"]')).toBeNull()
    w.unmount()
  })

  it('shows a subtitle under its label, and marks a disabled row', () => {
    const w = mountList()
    expect(row(w, 'auto').find('.aether-listbox__subtitle').text()).toBe('from the member type')
    expect(row(w, 'IPE 240').attributes('aria-disabled')).toBe('true')
    expect(row(w, 'IPE 200').attributes('aria-disabled')).toBeUndefined()
    w.unmount()
  })
})

describe('Listbox: one stop in the tab order', () => {
  const tabbable = (w: ReturnType<typeof mountList>) =>
    rows(w)
      .filter((r) => r.attributes('tabindex') === '0')
      .map((r) => r.attributes('data-lv'))

  it('is the chosen row', () => {
    const w = mountList('IPE 300')
    expect(tabbable(w)).toEqual(['IPE 300'])
    w.unmount()
  })

  it('is the first row that can be chosen when none is chosen', () => {
    const w = mountList(null, { options: [{ value: 'x', label: 'X', disabled: true }] })
    expect(tabbable(w)).toEqual(['IPE 200'])
    w.unmount()
  })

  it('goes back to the chosen row when a filter takes away the row the keys were on', async () => {
    const w = mountList('IPE 200')
    ;(row(w, 'IPE 200').element as HTMLElement).focus()
    await key(w, 'ArrowDown')
    expect(tabbable(w)).toEqual(['IPE 300'])
    await w.setProps({ groups: [groups[0]!].map((g) => ({ ...g, options: g.options.filter((o) => o.value !== 'IPE 300') })) })
    expect(tabbable(w)).toEqual(['IPE 200'])
    w.unmount()
  })

  it('is no row at all when the list is disabled, and a press chooses nothing', async () => {
    const w = mountList('IPE 200', { disabled: true })
    expect(tabbable(w)).toEqual([])
    expect(w.find('[role="listbox"]').attributes('aria-disabled')).toBe('true')
    await row(w, 'IPE 300').trigger('click')
    expect(chosen(w)).toEqual([])
    w.unmount()
  })
})

describe('Listbox: the keys move the focus; Enter, Space or a click chooses', () => {
  it('moves the focus down and up without choosing, passing over a disabled row', async () => {
    const w = mountList('IPE 200')
    ;(row(w, 'IPE 200').element as HTMLElement).focus()
    await key(w, 'ArrowDown')
    expect(focused()).toBe('IPE 300')
    await key(w, 'ArrowUp')
    expect(focused()).toBe('IPE 200')
    expect(chosen(w)).toEqual([])
    w.unmount()
  })

  it('crosses from the flat options into the first group, and wraps at the ends', async () => {
    const w = mountList('auto')
    ;(row(w, 'auto').element as HTMLElement).focus()
    await key(w, 'ArrowDown')
    expect(focused()).toBe('IPE 200')
    await key(w, 'End')
    expect(focused()).toBe('HEA 200')
    await key(w, 'ArrowDown')
    expect(focused()).toBe('auto')
    await key(w, 'Home')
    expect(focused()).toBe('auto')
    expect(chosen(w)).toEqual([])
    w.unmount()
  })

  it('chooses the focused row on Enter and on Space', async () => {
    const w = mountList('IPE 200')
    ;(row(w, 'IPE 200').element as HTMLElement).focus()
    await key(w, 'ArrowDown')
    await key(w, 'Enter')
    await key(w, 'End')
    await key(w, ' ')
    expect(chosen(w)).toEqual(['IPE 300', 'HEA 200'])
    w.unmount()
  })

  it('chooses a clicked row, and the chosen row again when it is pressed again', async () => {
    const w = mountList('IPE 200')
    await row(w, 'HEA 200').trigger('click')
    await row(w, 'IPE 200').trigger('click')
    await row(w, 'IPE 240').trigger('click')
    expect(chosen(w)).toEqual(['HEA 200', 'IPE 200'])
    w.unmount()
  })

  it('moves to the next row whose label starts with the letters typed', async () => {
    const w = mountList('IPE 200')
    ;(row(w, 'IPE 200').element as HTMLElement).focus()
    await key(w, 'h')
    expect(focused()).toBe('HEA 200')
    expect(chosen(w)).toEqual([])
    w.unmount()
  })

  it('leaves Escape and Tab to the page', async () => {
    const w = mountList('IPE 200')
    const box = w.find('[role="listbox"]')
    for (const k of ['Escape', 'Tab']) {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
      box.element.dispatchEvent(e)
      expect(e.defaultPrevented).toBe(false)
    }
    w.unmount()
  })

  it('puts the focus on the row that takes Tab when asked, for a filter above it', async () => {
    const w = mountList('IPE 300')
    ;(w.vm as unknown as { focus: () => void }).focus()
    await nextTick()
    expect(focused()).toBe('IPE 300')
    w.unmount()
  })
})

describe('Listbox: its size', () => {
  const sheet = stylesOf('controls/vue/Listbox.vue')

  it('is the given number of rows tall and scrolls past them', () => {
    const w = mountList('IPE 200', { rows: 5 })
    expect((w.find('[role="listbox"]').element as HTMLElement).style.getPropertyValue('--rows')).toBe('5')
    const box = declared(sheet, '.aether-listbox')
    expect(box['max-height']).toContain('var(--rows)')
    expect(box['overflow-y']).toBe('auto')
    w.unmount()
  })

  /* jsdom lays nothing out, so this reads the rules; the measure is Chrome's. A row the keys moved up
     to was scrolled to the box's top edge, under the sticky heading, and its focus ring was hidden. */
  it('keeps a row it scrolls to clear of the heading stuck at its top', () => {
    expect(declared(sheet, '.aether-listbox:has(.aether-listbox__heading)')['scroll-padding-top']).toBe('var(--heading)')
    const heading = declared(sheet, '.aether-listbox__heading')
    expect(heading['height']).toBe('var(--heading)')
    expect(heading['box-sizing']).toBe('border-box')
    expect(heading['white-space']).toBe('nowrap')
    expect(declared(sheet, '.aether-listbox')['--heading']).toMatch(/^[0-9.]+px$/)
  })

  it('gives each row the dense touch floor under a coarse pointer', () => {
    expect(declared(sheet, '.aether-listbox', '(pointer: coarse)')['--row']).toBe('var(--aether-touch-dense)')
    expect(declared(sheet, '.aether-listbox__row')['min-height']).toBe('var(--row)')
  })
})
