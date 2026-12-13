import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import Button from '../Button.vue'

describe('a list of records as block buttons', () => {
  it('draws each row as one named button, the current one on and aria-current, a refused one saying so', async () => {
    const rows = [
      { id: 'M12', summary: 'beam', refused: false },
      { id: 'M13', summary: 'column', refused: true },
    ]
    const opened: string[] = []
    const w = mount({
      render: () =>
        h(
          'ul',
          rows.map((r) =>
            h('li', [
              h(
                Button,
                { label: `${r.id}, ${r.summary}${r.refused ? ', refused' : ''}`, block: true, on: r.id === 'M12', 'aria-current': r.id === 'M12' ? 'true' : undefined, onClick: () => opened.push(r.id) },
                () => [h('span', { class: 'id' }, r.id), h('span', { class: 'summary' }, r.summary), r.refused ? h('span', { class: 'flag' }, 'refused') : null],
              ),
            ]),
          ),
        ),
    })
    const buttons = w.findAll('button')
    expect(buttons.map((b) => b.attributes('aria-label'))).toEqual(['M12, beam', 'M13, column, refused'])
    expect(buttons.map((b) => b.attributes('aria-current'))).toEqual(['true', undefined])
    expect(buttons.map((b) => b.classes().includes('aether-button--on'))).toEqual([true, false])
    expect(buttons.map((b) => b.findAll('.id, .summary, .flag').length)).toEqual([2, 3])
    await buttons[1]!.trigger('click')
    expect(opened).toEqual(['M13'])
  })
})

describe('a record row with a summary', () => {
  it('draws the label as the id and the summary after it, both in the accessible name, with no aria-label', () => {
    const w = mount(Button, { props: { label: 'M12', summary: 'beam, IPE 300, 6.0 m', block: true } })
    expect(w.classes()).toContain('aether-button--summary')
    expect([w.get('.aether-button__id').text(), w.get('.aether-button__summary').text()]).toEqual(['M12', 'beam, IPE 300, 6.0 m'])
    expect(w.text()).toBe('M12 beam, IPE 300, 6.0 m')
    expect(w.attributes('aria-label')).toBeUndefined()
  })

  it('leaves a button with no summary, and one with the default slot, as they were', () => {
    const plain = mount(Button, { props: { label: 'Open' } })
    expect(plain.classes()).not.toContain('aether-button--summary')
    expect(plain.find('.aether-button__id').exists()).toBe(false)
    const rich = mount(Button, { props: { label: 'M12, beam', summary: 'ignored' }, slots: { default: '<b>M12</b>' } })
    expect(rich.classes()).not.toContain('aether-button--summary')
    expect([rich.find('.aether-button__summary').exists(), rich.attributes('aria-label')]).toEqual([false, 'M12, beam'])
  })
})

describe('Button type', () => {
  it('is a plain button by default, and a form default with type submit', () => {
    expect(mount(Button, { props: { label: 'Open' } }).attributes('type')).toBe('button')
    expect(mount(Button, { props: { label: 'Save', type: 'submit' } }).attributes('type')).toBe('submit')
  })

  it('submits its form when pressed as type submit', async () => {
    const submitted: string[] = []
    const Form = {
      render: () =>
        h('form', { onSubmit: (e: Event) => (e.preventDefault(), submitted.push('form')) }, [h('input'), h(Button, { label: 'Save', type: 'submit' })]),
    }
    const w = mount(Form, { attachTo: document.body })
    await w.get('button').trigger('click')
    expect(submitted).toEqual(['form'])
    w.unmount()
  })
})

describe('Button as an opener', () => {
  it('draws on with `on`, and announces no pressed state', () => {
    const on = mount(Button, { props: { label: 'Diagram', on: true } })
    expect(on.classes()).toContain('aether-button--on')
    expect(on.attributes('aria-pressed')).toBeUndefined()
    expect(mount(Button, { props: { label: 'Diagram' } }).classes()).not.toContain('aether-button--on')
  })

  it('carries the aria-expanded and aria-controls its caller puts on it', () => {
    const w = mount(Button, { props: { label: 'Diagram' }, attrs: { 'aria-expanded': 'true', 'aria-controls': 'panel' } })
    expect(w.attributes('aria-expanded')).toBe('true')
    expect(w.attributes('aria-controls')).toBe('panel')
  })
})

describe('Button with rich content', () => {
  it('draws the default slot in the label place and keeps the label as its name', () => {
    const w = mount(Button, {
      props: { label: 'von Mises, 120 MPa' },
      slots: { default: '<b class="name">von Mises</b><i class="ramp"></i><span>120 MPa</span>' },
    })
    expect(w.find('.aether-button__content .name').text()).toBe('von Mises')
    expect(w.find('.aether-button__content .ramp').exists()).toBe(true)
    expect(w.attributes('aria-label')).toBe('von Mises, 120 MPa')
    expect(w.text()).toBe('von Mises120 MPa')
  })

  it('has no aria-label of its own without the slot, so its text names it', () => {
    expect(mount(Button, { props: { label: 'Open' } }).attributes('aria-label')).toBeUndefined()
  })

  it('fills its width as a bar with `block`', () => {
    expect(mount(Button, { props: { label: 'Summary', block: true } }).classes()).toContain('aether-button--block')
    expect(mount(Button, { props: { label: 'Summary' } }).classes()).not.toContain('aether-button--block')
  })
})

describe('Button danger', () => {
  it('draws as aether-button--danger, never a bare danger class an app rule could catch', () => {
    const w = mount(Button, { props: { label: 'Delete', tone: 'danger' } })
    expect(w.classes()).toContain('aether-button--danger')
    expect(w.classes()).not.toContain('danger')
  })
})
