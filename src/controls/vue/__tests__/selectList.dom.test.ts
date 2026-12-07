import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import { stylesOf } from '../../../__tests__/sfcRules'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

/* A Select's open list is drawn like its field: the field's text size and height, the options of a
 * group as written, and a panel at least as wide as the field, a row longer than the panel's cap
 * ending in an ellipsis. Those rules
 * apply only inside the sheet's `@supports (appearance: base-select)` block, the one place a browser
 * lets an option be styled, so they are read from that block. jsdom has no layout: the drawn sizes
 * were measured in Chrome 158 in the round that set these rules (aethereng/aether-ui-kit#1). */

const FILE = 'controls/vue/Select.vue'

/** The declarations of the rule whose selector is exactly `selector`, inside the base-select block. */
function based(selector: string): Record<string, string> {
  const supports = Array.from(stylesOf(FILE).cssRules).find(
    (r): r is CSSSupportsRule => r instanceof CSSSupportsRule && r.conditionText.includes('appearance: base-select'),
  )
  if (!supports) throw new Error('no @supports (appearance: base-select) block in the sheet')
  const found = Array.from(supports.cssRules).filter(
    (r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText.split(',').some((s) => s.trim() === selector),
  )
  if (!found.length) throw new Error(`no rule ${selector} in the base-select block`)
  const out: Record<string, string> = {}
  for (const r of found) for (const name of Array.from(r.style)) out[name] = r.style.getPropertyValue(name)
  return out
}

/** The field's own rule, outside the block: what the list has to match. */
function field(): Record<string, string> {
  const rule = Array.from(stylesOf(FILE).cssRules).find(
    (r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === '.aether-select',
  )
  if (!rule) throw new Error('no .aether-select rule')
  return Object.fromEntries(Array.from(rule.style).map((n) => [n, rule.style.getPropertyValue(n)]))
}

describe('Select: the open list is drawn at its field’s size', () => {
  it('writes an option at the text size the field reads, with a mouse and on touch', () => {
    // the field's size is a token the kit sets to 13.5px, and to 16px under a coarse pointer
    // (fieldHeight.dom.test.ts holds both); an option reads the same token, so it follows a host too
    expect(field()['font-size']).toBe('var(--aether-field-font-size)')
    expect(based('.aether-select option')['font-size']).toBe(field()['font-size'])
  })

  it('draws a row at the field’s height', () => {
    expect(field()['min-height']).toBe('var(--aether-field-height)')
    expect(based('.aether-select option')['min-height']).toBe(field()['min-height'])
  })
})

describe('Select: only the group label is in capitals', () => {
  it('draws the group label uppercase, letter-spaced and small', () => {
    const group = based('.aether-select optgroup')
    expect(group['text-transform']).toBe('uppercase')
    expect(group['letter-spacing']).toBe('0.04em')
  })

  it('draws an option in a group as written: every inherited look the label sets, the option sets back', () => {
    // An option inherits from its <optgroup>, so whatever the label's rule sets that is inherited
    // reaches every row of the group unless the row's own rule sets it. The population is the label
    // rule's own declarations, filtered by whether CSS inherits the property.
    const INHERITED = /^(font(-.*)?|letter-spacing|word-spacing|text-transform|text-align|line-height|white-space|color)$/
    const group = based('.aether-select optgroup')
    const option = based('.aether-select option')
    const reaching = Object.keys(group).filter((p) => INHERITED.test(p))
    expect(reaching.sort()).toEqual(['color', 'font-size', 'letter-spacing', 'text-transform'])
    for (const p of reaching) expect(option[p], `the option sets ${p} back`).toBeDefined()
    expect(option['text-transform']).toBe('none')
    expect(option['letter-spacing']).toBe('normal')
  })
})

describe('Select: the open panel is at least as wide as its field', () => {
  it('gives the panel the field’s width as its least, and no width in vw nor a fixed one', () => {
    // jsdom's parser drops a width of anchor-size(), a function it does not know, so the widths are read
    // from the rule's source text; the rule is found by the sheet first, so a renamed one fails there.
    // What these draw is measured in Chrome by selectList.browser.test.ts.
    expect(based('.aether-select::picker(select)')['box-sizing']).toBe('border-box')
    const style = parse(readFileSync(resolve(SRC, FILE), 'utf8')).descriptor.styles.map((s) => s.content).join('\n')
    const at = style.indexOf('.aether-select::picker(select) {')
    expect(at, 'the panel’s rule, as the source writes it').toBeGreaterThan(-1)
    const body = style.slice(at, style.indexOf('}', at)).replace(/\/\*[\s\S]*?\*\//g, '')
    const widths = Object.fromEntries([...body.matchAll(/(?:^|[\s{;])((?:min-|max-)?width)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
    // its most is the room its place leaves less the gutter, in the position-try rules: 100vw counts a vertical scrollbar
    expect(widths).toEqual({ 'min-width': 'anchor-size(width)' })
  })

  it('ends a long option in an ellipsis, on one line of a block row', () => {
    // a flex row clipped its text and drew no ellipsis: text-overflow reaches a block's own lines only
    const option = based('.aether-select option')
    expect(option['display']).toBe('block')
    expect(option['white-space']).toBe('nowrap')
    expect(option['overflow']).toBe('hidden')
    expect(option['text-overflow']).toBe('ellipsis')
  })
})
