import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import Scrim from '../Scrim.vue'
import { declared } from '../../../__tests__/sfcRules'

/* Scrim's contract with its caller: a named button that asks to close, laid where the caller's
 * custom properties say, tinted by a theme token. jsdom has no layout, so the placement is read from
 * the rules in ui-kit.css; the press and the name are read from the mounted part. */

function sharedSheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = readFileSync(resolve(__dirname, '../../../styles/ui-kit.css'), 'utf8')
  document.head.append(el)
  return el.sheet!
}

describe('Scrim', () => {
  it('is a button named by its label, outside any form submit', () => {
    const w = mount(Scrim, { props: { label: 'Close the results panel' } })
    expect(w.element.tagName).toBe('BUTTON')
    expect(w.attributes('type')).toBe('button')
    expect(w.attributes('aria-label')).toBe('Close the results panel')
    expect(w.classes()).toEqual(['aether-scrim'])
    w.unmount()
  })

  it('asks to close on a press, once per press', async () => {
    const w = mount(Scrim, { props: { label: 'Close' } })
    expect(w.emitted('close'), 'precondition: nothing asked before the press').toBeUndefined()
    await w.trigger('click')
    expect(w.emitted('close')).toEqual([[]])
    await w.trigger('click')
    expect(w.emitted('close')).toHaveLength(2)
    w.unmount()
  })

  it("passes the caller's attributes to the button, so a hook or a class reaches it", () => {
    const w = mount(Scrim, { props: { label: 'Close' }, attrs: { class: 'q-scrim', 'data-chrome': '' } })
    expect(w.classes()).toEqual(['aether-scrim', 'q-scrim'])
    expect(w.attributes('data-chrome')).toBe('')
    w.unmount()
  })

  it('covers where the caller says and stacks where the caller says, the whole viewport by default', () => {
    const rule = declared(sharedSheet(), '.aether-scrim')
    expect(rule.position).toBe('fixed')
    expect(rule.inset).toBe('var(--aether-scrim-inset)')
    expect(rule['z-index']).toBe('var(--aether-scrim-layer)')
    expect(rule.background).toBe('var(--aether-scrim)')
    // A UA button draws a border and a padding; both would show at the scrim's edge.
    expect(rule.border).toMatch(/^(0|0px|none)/)
    expect(rule.padding).toMatch(/^0(px)?$/)
  })

  it('defines its tint, inset and layer in the kit, the inset covering the whole viewport', () => {
    const root = declared(sharedSheet(), ':root')
    expect(root['--aether-scrim']).toMatch(/^rgba\(/)
    expect(root['--aether-scrim-inset']).toBe('0')
    expect(root['--aether-scrim-layer']).toBe('auto')
  })

  it('shows keyboard focus inside its own edge, where the viewport cannot clip it', () => {
    const rule = declared(sharedSheet(), '.aether-scrim:focus-visible')
    expect(rule.outline).toContain('var(--aether-cool)')
    expect(rule['outline-offset']).toBe('-2px')
  })
})
