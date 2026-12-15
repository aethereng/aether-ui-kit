import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Badge from '../Badge.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

/* Badge is almost all CSS, so these pin the two things that are not: the contract with the caller
 * (a tone class and slotted content, nothing else) and the two boundaries it must not cross:
 * becoming interactive, or learning what a domain state means. */

describe('Badge', () => {
  it('renders a span, not a control', () => {
    /* The reason this is not Chip. A marker exposed as a button is announced as operable and
     * lands in the tab order, so a row of six status counts becomes six things to tab past that
     * do nothing when activated. */
    const w = mount(Badge, { slots: { default: 'ALL PASS' } })
    expect(w.element.tagName).toBe('SPAN')
    expect(w.find('button').exists()).toBe(false)
    expect(w.attributes('tabindex')).toBeUndefined()
    expect(w.attributes('role')).toBeUndefined()
    w.unmount()
  })

  it('defaults to neutral', () => {
    const w = mount(Badge, { slots: { default: '6' } })
    expect(w.classes()).toContain('aether-badge--neutral')
    w.unmount()
  })

  it.each(['success', 'warning', 'danger'] as const)('carries the %s tone as a class', (tone) => {
    const w = mount(Badge, { props: { tone }, slots: { default: 'x' } })
    expect(w.classes()).toContain(`aether-badge--${tone}`)
    // Exactly one tone at a time: a stale class alongside a new one would paint the wrong colour.
    expect(w.classes().filter((c) => c.startsWith('aether-badge--'))).toHaveLength(1)
    w.unmount()
  })

  it('renders the caller’s text verbatim', () => {
    const w = mount(Badge, { props: { tone: 'danger' }, slots: { default: '3 FAIL' } })
    expect(w.text()).toBe('3 FAIL')
    w.unmount()
  })

  it('has no opinion about what produced the tone', () => {
    /* The boundary that matters. There is no `status` prop mapping "singular" or "verified" onto a
     * colour: the host owns domain -> tone, the kit owns tone -> pixels. Same rule as `suffix`,
     * where the kit renders a unit and never knows one. If a domain vocabulary ever appears in
     * this component's props, this is the test that should have stopped it. `live` is a look (a
     * dot that pulses), and which states are running stays the caller's to say; `bare`, `dot`, `dotTone`, `wrap` and `edged`
     * are looks too. */
    expect(Object.keys(Badge.props ?? {})).toEqual(['tone', 'live', 'bare', 'dot', 'dotTone', 'wrap', 'edged'])

    // "verified" is content the caller chose; it changes nothing about the rendering.
    const w = mount(Badge, { props: { tone: 'success' }, slots: { default: 'verified' } })
    expect(w.classes()).toContain('aether-badge--success')
    w.unmount()
  })

  it('renders no wrapper for a row; a row of badges is a caller’s flex container', () => {
    // Same reasoning .aether-button-group gets: no shared state, no active member, nothing to model.
    const w = mount(Badge, { slots: { default: 'a' } })
    expect(w.element.children).toHaveLength(0)
    w.unmount()
  })

  it('draws a live badge with a leading dot that a reader skips, its words unchanged', () => {
    const w = mount(Badge, { props: { live: true }, slots: { default: 'Live' } })
    expect(w.classes()).toEqual(['aether-badge', 'aether-badge--neutral', 'aether-badge--live'])
    const dot = w.get('.aether-badge__live')
    expect([dot.element, dot.attributes('aria-hidden'), dot.text()]).toEqual([w.element.firstElementChild, 'true', ''])
    expect(w.text()).toBe('Live')
    w.unmount()
  })

  it('draws a bare badge with no pill, its words in the tone drawn toward the ink, and a filled badge keeps its ground', () => {
    const bare = mount(Badge, { props: { live: true, bare: true }, slots: { default: 'Live' } })
    expect(bare.classes()).toEqual(['aether-badge', 'aether-badge--neutral', 'aether-badge--live', 'aether-badge--bare'])
    expect([bare.find('.aether-badge__live').exists(), bare.text()]).toEqual([true, 'Live'])
    bare.unmount()
    const sheet = stylesOf('controls/vue/Badge.vue')
    expect(declared(sheet, '.aether-badge--bare')).toMatchObject({
      background: 'none',
      'border-color': 'transparent',
      padding: '0px',
      color: 'color-mix(in srgb, var(--aether-badge-tone) var(--aether-badge-bare-share), var(--aether-ink))',
    })
    expect(declared(sheet, '.aether-badge--bare.aether-badge--neutral.aether-badge--live')).toEqual({
      '--aether-badge-tone': 'var(--aether-tone-info)',
    })
    expect(declared(sheet, '.aether-badge--bare.aether-badge--live')).toEqual({ '--aether-badge-live': 'var(--aether-badge-tone)' })
    // The other arm: without `bare` the class is absent and the neutral pill keeps its ground and edge.
    const filled = mount(Badge, { props: { live: true }, slots: { default: 'Live' } })
    expect(filled.classes()).not.toContain('aether-badge--bare')
    filled.unmount()
    expect(declared(sheet, '.aether-badge--neutral')).toMatchObject({
      background: 'var(--aether-panel)',
      'border-color': 'var(--aether-line-strong)',
    })
  })

  it('draws an edged badge with the tone as its edge and its wash as its ground, the words in the ink', () => {
    const edged = mount(Badge, { props: { tone: 'danger', edged: true }, slots: { default: 'Too large' } })
    expect([edged.classes(), edged.text()]).toEqual([['aether-badge', 'aether-badge--danger', 'aether-badge--edged'], 'Too large'])
    edged.unmount()
    const sheet = stylesOf('controls/vue/Badge.vue')
    expect(declared(sheet, '.aether-badge--edged')).toEqual({ color: 'var(--aether-ink)' })
    for (const tone of ['success', 'warning', 'danger']) {
      expect(declared(sheet, `.aether-badge--edged.aether-badge--${tone}`), tone).toEqual({
        background: `var(--aether-tone-${tone}-wash)`,
        'border-color': `var(--aether-tone-${tone})`,
      })
    }
    // The other arms: a badge not edged keeps its fill, and bare takes the place of edged where both are set.
    const filled = mount(Badge, { props: { tone: 'danger' }, slots: { default: 'Too large' } })
    expect(filled.classes()).toEqual(['aether-badge', 'aether-badge--danger'])
    filled.unmount()
    expect(declared(sheet, '.aether-badge--danger')).toMatchObject({ background: 'var(--aether-tone-danger)', color: 'var(--aether-warm-ink)' })
    const both = mount(Badge, { props: { tone: 'danger', edged: true, bare: true }, slots: { default: 'Too large' } })
    expect(both.classes()).toEqual(['aether-badge', 'aether-badge--danger', 'aether-badge--bare'])
    both.unmount()
  })

  it('draws no dot on a badge that is not live', () => {
    const w = mount(Badge, { props: { tone: 'success' }, slots: { default: 'Solved' } })
    expect([w.find('.aether-badge__live').exists(), w.classes()]).toEqual([false, ['aether-badge', 'aether-badge--success']])
    w.unmount()
  })
})
