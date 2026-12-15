// @vitest-environment node
// Select's filled look, mounted live in a browser beside a filled Button and a plain Select: the filled ground, edge,
// shadow and weight read from the filled Button's tokens, the read-only, disabled and compact states over it, the open
// list's rows at their own weight, and a host's tokens reaching it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Select from '${partPath('Select.vue')}'
import Button from '${partPath('Button.vue')}'
const options = [{ value: 'a', label: 'Linear static' }, { value: 'b', label: 'Modal' }]
const sel = (id, props = {}) => h(Select, { id, 'aria-label': id, modelValue: 'a', options, ...props })
createApp({
  render: () => h('div', { style: 'width: 360px; padding: 20px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; background: var(--aether-surface)' }, [
    sel('plain'),
    sel('filled', { variant: 'filled' }),
    sel('plain-ro', { readonly: true }),
    sel('filled-ro', { variant: 'filled', readonly: true }),
    sel('filled-off', { variant: 'filled', disabled: true }),
    h('div', { style: 'display: flex; gap: 6px; align-items: flex-start' }, [
      sel('filled-compact', { variant: 'filled', size: 'compact' }),
      h(Button, { id: 'button', variant: 'filled', label: 'Share' }),
    ]),
    h('div', { style: '--aether-button-fill: rgb(1, 2, 3); --aether-button-filled-shadow: 0 4px 10px rgb(255, 0, 0); display: flex; flex-direction: column; gap: 6px; width: 100%' }, [
      sel('host-filled', { variant: 'filled' }),
      sel('host-plain'),
    ]),
  ]),
}).mount('#app')
`
const IDS = ['plain', 'filled', 'plain-ro', 'filled-ro', 'filled-off', 'filled-compact', 'button', 'host-filled', 'host-plain']

type Look = { background: string; border: string; shadow: string; color: string; weight: string; opacity: string; height: number; chevron: string | null; row: string | null }
type Read = { looks: Record<string, Look>; tokens: Record<string, string>; baseSelect: boolean }

describe("Select's filled look, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-select'), async (page) => {
      const looks = (await page.evaluate(`Object.fromEntries(${JSON.stringify(IDS)}.map((id) => {
        const e = document.getElementById(id), s = getComputedStyle(e), r = e.getBoundingClientRect()
        const words = e.querySelector('.aether-select__button') ?? e, row = e.querySelector('option:not(:checked)')
        return [id, { background: s.backgroundColor, border: s.borderTopColor, shadow: s.boxShadow, color: s.color, weight: getComputedStyle(words).fontWeight,
          opacity: s.opacity, height: r.height, chevron: e.tagName === 'SELECT' ? getComputedStyle(e, '::picker-icon').visibility : null,
          row: row ? getComputedStyle(row).fontWeight : null }]
      }))`)) as Read['looks']
      const tokens = (await page.evaluate(`(() => {
        const p = document.createElement('i'); document.body.append(p)
        const read = (v) => { p.style.color = v; return getComputedStyle(p).color }
        return { fill: read('var(--aether-button-fill)'), line: read('var(--aether-line)'), strong: read('var(--aether-line-strong)'), ink: read('var(--aether-ink)'),
          ground: read('var(--aether-field-ground)') }
      })()`)) as Read['tokens']
      return { looks, tokens, baseSelect: (await page.evaluate(`CSS.supports('appearance', 'base-select')`)) as boolean }
    })
  }, 90_000)

  it('runs where the kit draws the field: Chrome with appearance: base-select', () => {
    expect(read.baseSelect).toBe(true)
  })

  it('draws a filled Select as the filled Button beside it: its ground, the soft line, its shadow, the ink at the medium weight', () => {
    const { filled, button } = read.looks
    expect(filled!.background).toBe(read.tokens.fill)
    expect(filled!.background).toBe(button!.background)
    expect(filled!.border).toBe(read.tokens.line)
    expect(filled!.shadow).toBe(button!.shadow)
    expect(filled!.color).toBe(read.tokens.ink)
    expect(filled!.weight).toBe('500')
  })

  it('leaves a Select with no variant as it was: the field ground, the strong edge, no shadow, the regular weight', () => {
    const { plain } = read.looks
    expect([plain!.background, plain!.border, plain!.shadow, plain!.weight]).toEqual([read.tokens.ground, read.tokens.strong, 'none', '400'])
  })

  it('keeps the read-only edge and hides the chevron on a filled Select that is read only, its ground still filled', () => {
    const { 'filled-ro': ro, 'plain-ro': plainRo } = read.looks
    expect([ro!.border, ro!.chevron, ro!.opacity]).toEqual([plainRo!.border, 'hidden', '1'])
    expect(ro!.background).toBe(read.tokens.fill)
  })

  it('dims a disabled filled Select as every control that cannot be used', () => {
    expect(read.looks['filled-off']!.opacity).toBe('0.55')
  })

  it("stands a compact filled Select at a filled button's height, and a filled field at a plain field's", () => {
    expect(read.looks['filled-compact']!.height).toBeCloseTo(read.looks.button!.height, 0)
    expect(read.looks.filled!.height).toBeCloseTo(read.looks.plain!.height, 0)
  })

  it("keeps the open list's rows at their own weight", () => {
    expect(read.looks.filled!.row).toBe('400')
    expect(read.looks.filled!.row).toBe(read.looks.plain!.row)
  })

  it("takes a host's filled ground and shadow as a filled button does, and leaves a plain Select on the field ground", () => {
    const { 'host-filled': host, 'host-plain': hostPlain } = read.looks
    expect(host!.background).toBe('rgb(1, 2, 3)')
    expect(host!.shadow).toContain('rgb(255, 0, 0)')
    expect([hostPlain!.background, hostPlain!.shadow]).toEqual([read.looks.plain!.background, 'none'])
  })
})
