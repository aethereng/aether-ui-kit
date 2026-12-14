import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import SidePane from '../SidePane.vue'

/* SidePane's markup and what it asks for, in jsdom: the form read from the window's width, the handle's
 * separator contract, a key's request, the slot's props, and the host's attributes reaching the pane. The
 * drawn widths, the push and the drag are SidePane.course.browser.test.ts's. */

const mounted: VueWrapper[] = []
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  resize(1024)
})
function resize(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  window.dispatchEvent(new Event('resize'))
}
function pane(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const w = mount(SidePane, {
    props: { label: 'Inspector', ...props },
    attrs,
    slots: {
      default: (p: { form: string; height: string; close: () => void }) => h('button', { id: 'inside', onClick: p.close }, `${p.form} ${p.height}`),
      peek: () => h('span', { id: 'peek' }, 'Deflection 19.4 mm'),
    },
    attachTo: document.body,
  })
  mounted.push(w)
  return w
}

describe('SidePane', () => {
  it("takes the host's id and class on the pane itself, a landmark named by its label", () => {
    const w = pane({}, { id: 'inspector', class: 'host-pane' })
    const aside = w.find('aside')
    expect(aside.exists()).toBe(true)
    expect([aside.attributes('id'), aside.classes('host-pane'), aside.attributes('aria-label')]).toEqual(['inspector', true, 'Inspector'])
  })

  it("reads its form from the window's width and emits it at mount and at each change", async () => {
    resize(1440)
    const w = pane()
    expect(w.find('aside').attributes('data-form')).toBe('column')
    resize(1024)
    resize(1100)
    resize(375)
    await nextTick()
    expect(w.emitted('form')).toEqual([['column'], ['panel'], ['sheet']])
    expect(w.find('aside').attributes('data-form')).toBe('sheet')
  })

  it('draws the handle and the peek only as a sheet, the handle a focusable separator valued by the height and named for it', async () => {
    resize(1024)
    const w = pane({ height: 'half', heightNames: { peek: 'Strip', half: 'Half way', full: 'Whole' } })
    expect(w.find('[role="separator"]').exists()).toBe(false)
    expect(w.find('#peek').exists()).toBe(false)
    resize(375)
    await nextTick()
    const grab = w.get('[role="separator"]')
    expect([grab.attributes('tabindex'), grab.attributes('aria-orientation'), grab.attributes('aria-label')]).toEqual(['0', 'horizontal', 'Inspector height'])
    expect([grab.attributes('aria-valuemin'), grab.attributes('aria-valuemax'), grab.attributes('aria-valuenow'), grab.attributes('aria-valuetext')]).toEqual(['0', '2', '1', 'Half way'])
    expect(grab.attributes('aria-controls')).toBe(w.get('.aether-side-pane__body').attributes('id'))
    expect(w.get('aside').attributes('data-height')).toBe('half')
    expect(w.find('#peek').exists()).toBe(true)
  })

  it('asks for the next height on a key, and for nothing on a key it leaves alone or that would not move it', async () => {
    resize(375)
    const w = pane({ height: 'full', handleLabel: 'Results height' })
    const grab = w.get('[role="separator"]')
    expect(grab.attributes('aria-label')).toBe('Results height')
    for (const key of ['ArrowDown', 'Home', 'Enter', 'ArrowUp', 'End', 'Tab', 'ArrowLeft']) await grab.trigger('keydown', { key })
    expect(w.emitted('update:height')).toEqual([['half'], ['peek'], ['peek']])
  })

  it('gives its slot the form, the height and a close that asks a panel to go in, and closes on Escape inside a panel', async () => {
    resize(1024)
    const w = pane({ open: true })
    expect(w.get('#inside').text()).toBe('panel peek')
    await w.get('#inside').trigger('click')
    await w.get('#inside').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('update:open')).toEqual([[false], [false]])
  })

  it('brings a sheet that is up down to its peek on Escape inside, and leaves a peek alone', async () => {
    resize(375)
    const w = pane({ height: 'half' })
    await w.get('#inside').trigger('keydown', { key: 'Escape' })
    await w.setProps({ height: 'peek' })
    await w.get('#inside').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('update:height')).toEqual([['peek']])
  })
})
