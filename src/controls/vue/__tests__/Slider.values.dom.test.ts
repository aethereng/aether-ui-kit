import { afterEach, describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Slider from '../Slider.vue'
import NumberField from '../NumberField.vue'

/* Slider over a set of values, with a box where the read-out is, and with an id on its range. The set
 * here is unevenly spaced and arrives unsorted, with a member twice. */

const SET = [16, 6, 8, 10, 32, 8]

afterEach(() => {
  document.body.innerHTML = ''
})

async function settled() {
  await nextTick()
  await nextTick()
}

function mountSet(modelValue: number, props: Record<string, unknown> = {}, take = true) {
  const asked: number[] = []
  const w = mount(Slider, {
    props: {
      modelValue,
      values: SET,
      'onUpdate:modelValue': (v: number) => {
        asked.push(v)
        if (take) void w.setProps({ modelValue: v })
      },
      ...props,
    },
    attachTo: document.body,
  })
  const range = w.get('input[type="range"]').element as HTMLInputElement
  const drag = async (index: string) => {
    range.value = index
    range.dispatchEvent(new Event('input'))
    await settled()
  }
  return { w, range, asked, drag }
}

describe('Slider over a set: the range runs over the set’s indices', () => {
  it('runs from 0 to the last index by 1, the thumb on the held member’s index', () => {
    const { range, w } = mountSet(10)
    expect([range.min, range.max, range.step, range.value]).toEqual(['0', '4', '1', '2'])
    expect(w.element.getAttribute('style')).toContain('--at: 0.5')
  })

  it('asks for the member at the index dragged to, one member per step whatever the gap', async () => {
    const { drag, asked } = mountSet(10)
    await drag('3')
    await drag('4')
    await drag('0')
    expect(asked).toEqual([16, 32, 6])
  })

  it('puts the thumb back on the held member when the parent refuses', async () => {
    const { range, drag, asked } = mountSet(10, {}, false)
    await drag('4')
    expect(asked).toEqual([32])
    expect(range.value).toBe('2')
  })

  it('puts the thumb on the nearest member for a held value that is not one, and shows the value held', () => {
    const { range, w } = mountSet(13)
    expect(range.value).toBe('3')
    expect(w.get('.aether-slider__readout').text()).toBe('13')
  })

  it('announces the member, through format and with the suffix, never the index', () => {
    const bare = mountSet(10)
    expect(bare.range.getAttribute('aria-valuetext')).toBe('10')
    bare.w.unmount()
    const dressed = mountSet(10, { format: (v: number) => v.toFixed(1), suffix: 'mm' })
    expect(dressed.range.getAttribute('aria-valuetext')).toBe('10.0 mm')
  })

  it('sets a tick at its value, between the two members it falls between', () => {
    const { w } = mountSet(10, { ticks: [{ value: 8 }, { value: 24 }, { value: 40 }] })
    const at = w.findAll('.aether-slider__tick').map((t) => t.attributes('style'))
    expect(at).toEqual(['--at: 0.25;', '--at: 0.875;', '--at: 1;'])
  })
})

describe('Slider with a box', () => {
  it('draws a kit NumberField where the read-out is, sharing the set and the suffix', () => {
    const { w } = mountSet(10, { box: true, suffix: 'mm', disabled: false })
    expect(w.find('.aether-slider__readout').exists()).toBe(false)
    const box = w.getComponent(NumberField)
    expect(box.classes()).toContain('aether-slider__box')
    expect(box.props('values')).toEqual(SET)
    expect(box.props('suffix')).toBe('mm')
    expect(box.props('modelValue')).toBe(10)
    const el = box.get('input').element as HTMLInputElement
    expect([el.min, el.max]).toEqual(['6', '32'])
  })

  it('shares min, max and step without a set', () => {
    const w = mount(Slider, { props: { modelValue: 4, min: 2, max: 9, step: 0.5, box: true } })
    expect(w.getComponent(NumberField).props()).toMatchObject({ min: 2, max: 9, step: 0.5 })
  })

  it('asks for the member a number typed in the box comes to, and the range follows', async () => {
    const { w, range, asked } = mountSet(10, { box: true })
    const el = w.getComponent(NumberField).get('input').element as HTMLInputElement
    Object.defineProperty(el, 'validity', { value: { badInput: false }, configurable: true })
    el.focus()
    el.value = '20'
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new FocusEvent('blur'))
    await settled()
    expect(asked).toEqual([16])
    expect(range.value).toBe('3')
  })

  it('asks for nothing when the box is emptied', async () => {
    const { w, asked } = mountSet(10, { box: true })
    const el = w.getComponent(NumberField).get('input').element as HTMLInputElement
    Object.defineProperty(el, 'validity', { value: { badInput: false }, configurable: true })
    el.value = ''
    el.dispatchEvent(new FocusEvent('blur'))
    await settled()
    expect(asked).toEqual([])
  })

  it('names the box by the labels that name the range: a <label for> the inputId, and a <label> round it', async () => {
    const host = document.createElement('div')
    host.innerHTML = '<label for="size-r">Bar size</label><div id="slot"></div>'
    document.body.append(host)
    const w = mount(Slider, { props: { modelValue: 10, values: SET, box: true, inputId: 'size-r' }, attachTo: host.querySelector('#slot')! })
    await settled()
    const range = w.get('input[type="range"]').element as HTMLInputElement
    expect(range.id).toBe('size-r')
    const label = host.querySelector('label')!
    expect(label.id).not.toBe('')
    expect(w.getComponent(NumberField).get('input').attributes('aria-labelledby')).toBe(label.id)

    const round = document.createElement('label')
    round.id = 'own'
    round.append('Bar size')
    document.body.append(round)
    const inside = mount(Slider, { props: { modelValue: 10, values: SET, box: true }, attachTo: round })
    await settled()
    expect(inside.getComponent(NumberField).get('input').attributes('aria-labelledby')).toBe('own')
  })

  it('leaves the box without a name when nothing names the range', async () => {
    const { w } = mountSet(10, { box: true })
    await settled()
    expect(w.getComponent(NumberField).get('input').attributes('aria-labelledby')).toBeUndefined()
  })
})

describe('Slider without values, box or inputId', () => {
  it('puts no id on the range and draws the read-out, as before', () => {
    const w = mount(Slider, { props: { modelValue: 3, min: 0, max: 10 } })
    expect(w.get('input').attributes('id')).toBeUndefined()
    expect(w.find('.aether-slider__readout').exists()).toBe(true)
    expect(w.findComponent(NumberField).exists()).toBe(false)
  })
})
