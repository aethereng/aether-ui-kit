import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type VNode } from 'vue'
import { useDismiss } from '../composables'
import NumberField from '../NumberField.vue'
import RecordField from '../../../records/vue/RecordField.vue'
import { formFields } from '../../../records/core'
import { PARTS, UNITS } from '../../../records/core/__tests__/toy'
import { pastThisMillisecond } from '../../../__tests__/clock'

const sizeField = formFields(PARTS, '', { ids: () => [], word: (kind) => kind }).find((f) => f.name === 'size')!

/* The Vue form of bindDismiss: what it reads from its refs, and that it lets go of the window with
 * the component. The rules themselves are tested in controls/core. */

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useDismiss', () => {
  const open = ref(false)
  const Popover = defineComponent({
    /* `holds` draws what the popover holds, a button where it is not given. */
    props: { first: { type: Boolean, default: undefined }, holds: { type: Function, default: undefined } },
    setup(props) {
      const root = ref<HTMLElement | null>(null)
      const control = ref<HTMLElement | null>(null)
      useDismiss(open, root, () => control.value, props.first === undefined ? undefined : { first: props.first })
      return () =>
        h('div', [
          h('div', { ref: root }, [
            h('button', { ref: control, id: 'control' }, 'Open'),
            open.value ? h('div', { id: 'panel' }, [props.holds ? (props.holds as () => VNode)() : h('button', { id: 'in' }, 'In')]) : null,
          ]),
          h('button', { id: 'out' }, 'Out'),
        ])
    },
  })

  it('closes on Escape, handing focus to the control, and on a press outside', async () => {
    open.value = true
    const w = mount(Popover, { attachTo: document.body })
    const inside = w.get('#in').element as HTMLElement
    inside.focus()
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    inside.dispatchEvent(e)
    await nextTick()
    expect(open.value).toBe(false)
    expect(document.activeElement).toBe(w.get('#control').element)
    expect(e.defaultPrevented).toBe(true)

    open.value = true
    await nextTick()
    w.get('#in').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(open.value).toBe(true)
    w.get('#out').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(open.value).toBe(false)
    w.unmount()
  })

  it('passes its options to the core: first false leaves Escape unmarked', async () => {
    open.value = true
    const w = mount(Popover, { props: { first: false }, attachTo: document.body })
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    w.get('#in').element.dispatchEvent(e)
    expect(open.value).toBe(false)
    expect(e.defaultPrevented).toBe(false)
    w.unmount()
  })

  /* A field in the popover that holds typed text uses Escape to put the held value back; the popover stays open on that key and
   * closes on the next. */
  it.each([
    ['NumberField', () => h(NumberField, { modelValue: 2 }), 'input', '9', '2'],
    ['RecordField', () => h(RecordField, { field: sizeField, value: 0.0125, units: UNITS }), 'input[data-field="size"]', '20', '12.5'],
  ])('a %s in it that uses Escape keeps it open, and the next Escape closes it', async (_name, draw, box, typed, held) => {
    open.value = true
    const w = mount(Popover, { props: { holds: draw }, attachTo: document.body })
    try {
      const el = w.get(box).element as HTMLInputElement
      // jsdom sets no badInput on a number box; a typed number is no bad input
      Object.defineProperty(el, 'validity', { value: { badInput: false }, configurable: true })
      el.focus()
      el.value = typed
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const esc = (): KeyboardEvent => {
        // RecordField hears Escape on its box, around the input: the clock moves past the mount first (see clock.ts)
        pastThisMillisecond()
        const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        el.dispatchEvent(e)
        return e
      }
      const first = esc()
      await nextTick()
      expect(first.defaultPrevented).toBe(true)
      expect(el.value).toBe(held)
      expect(open.value).toBe(true)
      expect(w.find('#panel').exists()).toBe(true)
      const next = esc()
      await nextTick()
      expect(next.defaultPrevented).toBe(true)
      expect(open.value).toBe(false)
      expect(document.activeElement).toBe(w.get('#control').element)
    } finally {
      w.unmount()
    }
  })

  it('lets go of the window with the component', async () => {
    open.value = true
    const w = mount(Popover, { attachTo: document.body })
    w.unmount()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(open.value).toBe(true)
  })
})
