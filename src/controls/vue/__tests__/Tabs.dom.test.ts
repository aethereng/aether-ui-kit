import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import Tabs from '../Tabs.vue'

/* Tabs' markup and what a press asks for, which jsdom can read. The keys, the focus and the look are
 * read in a browser by Tabs.keys.browser.test.ts. */
const TABS = [
  { id: 'file', label: 'File' },
  { id: 'chat', label: 'Agent', count: 1200 },
  { id: 'log', label: 'Log', disabled: true },
]

describe('Tabs', () => {
  it('draws a named tablist of tabs, the chosen one selected and the one tab stop, its panel labelled by it', () => {
    const w = mount(Tabs, { props: { tabs: TABS, modelValue: 'chat', label: 'Detail' }, slots: { default: ({ tab }: { tab: string }) => h('p', `pane ${tab}`) } })
    const list = w.get('[role="tablist"]')
    expect(list.attributes('aria-label')).toBe('Detail')
    const tabs = w.findAll('[role="tab"]')
    expect(tabs.map((t) => [t.attributes('aria-selected'), t.attributes('tabindex')])).toEqual([
      ['false', '-1'],
      ['true', '0'],
      ['false', '-1'],
    ])
    expect(tabs[1]!.text()).toBe(`Agent ${(1200).toLocaleString()}`)
    expect(tabs[2]!.attributes('disabled')).toBeDefined()
    const panel = w.get('[role="tabpanel"]')
    expect(panel.attributes('aria-labelledby')).toBe(tabs[1]!.attributes('id'))
    expect(tabs[1]!.attributes('aria-controls')).toBe(panel.attributes('id'))
    expect(tabs[0]!.attributes('aria-controls')).toBeUndefined()
    expect(panel.text()).toBe('pane chat')
    w.unmount()
  })

  it('asks for a tab on a press, and not for the chosen one or a disabled one', async () => {
    const w = mount(Tabs, { props: { tabs: TABS, modelValue: 'file', label: 'Detail' } })
    const tabs = w.findAll('[role="tab"]')
    await tabs[1]!.trigger('click')
    await tabs[0]!.trigger('click')
    await tabs[2]!.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['chat']])
    w.unmount()
  })

  it('draws no panel without a default slot, and puts #end in the strip outside the tablist', () => {
    const w = mount(Tabs, { props: { tabs: TABS, modelValue: 'file', label: 'Detail' }, slots: { end: () => h('button', { id: 'close' }, 'Close') } })
    expect(w.find('[role="tabpanel"]').exists()).toBe(false)
    expect(w.get('#close').element.closest('[role="tablist"]')).toBeNull()
    expect(w.get('#close').element.closest('.aether-tabs__strip')).not.toBeNull()
    w.unmount()
  })

  it('puts the tab stop on the first open tab when the value names no tab', () => {
    const w = mount(Tabs, { props: { tabs: TABS, modelValue: 'gone', label: 'Detail' } })
    expect(w.findAll('[role="tab"]').map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    expect(w.findAll('[aria-selected="true"]')).toHaveLength(0)
    w.unmount()
  })
})
