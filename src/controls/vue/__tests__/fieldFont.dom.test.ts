import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import { stylesOf } from '../../../__tests__/sfcRules'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

/* The words a person reads in the rows of Menu, Listbox, DateField and Select are drawn at the fields'
 * text size, --aether-field-font-size (ui-kit.css: 13.5px with a mouse, 16px under a coarse pointer),
 * so a host that sets the token moves every row with the fields. Every font-size these four parts
 * declare is read here, wherever it sits in the sheet; a size kept apart on purpose is named below, and
 * its reason is the comment on the line above it. jsdom resolves no var(): the drawn sizes were measured
 * in Chrome 158 in the round that set these rules (aethereng/aether-ui-kit, the font sizes issue). */

const PARTS = ['Menu', 'Listbox', 'DateField', 'Select'] as const
const FIELD = 'var(--aether-field-font-size)'

/** The sizes kept apart from the token, each with the reason its comment gives. */
const KEPT: Record<string, string> = {
  'Listbox .aether-listbox__heading': '11px',
  'Menu .aether-menu__heading': 'var(--aether-text-sm)',
  'Select .aether-select optgroup': '11px',
  'DateField .aether-datefield__nav': '15px',
  'DateField .aether-datefield__wk': '10.5px',
}

/** Menu's trigger stands in a toolbar beside Buttons and draws at their size. */
const CONTROL: Record<string, string> = { 'Menu .aether-menu__trigger': 'var(--aether-control-font-size)' }

type Found = { part: string; selector: string; value: string }

function walk(rules: CSSRuleList, part: string, out: Found[]): Found[] {
  for (const r of Array.from(rules)) {
    if (r instanceof CSSStyleRule) {
      const value = r.style.getPropertyValue('font-size')
      if (value) for (const s of r.selectorText.split(',')) out.push({ part, selector: s.trim(), value })
    } else if ('cssRules' in r) {
      walk((r as CSSGroupingRule).cssRules, part, out)
    }
  }
  return out
}

const found = PARTS.flatMap((p) => walk(stylesOf(`controls/vue/${p}.vue`).cssRules, p, []))
const at = (key: string) => found.filter((f) => `${f.part} ${f.selector}` === key).map((f) => f.value)

describe('the rows of Menu, Listbox, DateField and Select read the fields’ text size', () => {
  it('reads every font-size the four parts declare', () => {
    expect(found.length, 'the sheets were read').toBeGreaterThanOrEqual(10)
    for (const p of PARTS) expect(found.some((f) => f.part === p), p).toBe(true)
  })

  it('draws each part’s rows at the token', () => {
    expect(at('Menu .aether-menu__item')).toEqual([FIELD])
    expect(at('Listbox .aether-listbox__row')).toEqual([FIELD])
    expect(at('DateField .aether-datefield__caption')).toEqual([FIELD])
    expect(at('DateField .aether-datefield__day')).toEqual([FIELD])
    expect(at('DateField .aether-datefield__input')).toEqual([FIELD])
    expect(at('Select .aether-select')).toEqual([FIELD])
    expect(at('Select .aether-select option')).toEqual([FIELD])
  })

  it('draws a Listbox row’s second line a step under the token, so it moves with it', () => {
    expect(at('Listbox .aether-listbox__subtitle')).toEqual(['calc(var(--aether-field-font-size) - 1.5px)'])
  })

  it('declares no fixed size but the ones kept apart on purpose', () => {
    for (const f of found) {
      const key = `${f.part} ${f.selector}`
      // `font: inherit` sets the size to its parent's: no size of its own
      if (f.value.includes('--aether-field-font-size') || f.value === 'inherit') continue
      const allowed = KEPT[key] ?? CONTROL[key]
      expect(allowed, `${key} is drawn at ${f.value}, apart from the token`).toBe(f.value)
    }
  })

  it('says why each kept size is kept, in a comment on the line above it', () => {
    for (const [key, value] of Object.entries(KEPT)) {
      const [part, ...sel] = key.split(' ')
      const css = parse(readFileSync(resolve(SRC, `controls/vue/${part}.vue`), 'utf8')).descriptor.styles.map((s) => s.content).join('\n')
      const start = css.indexOf(`${sel.join(' ')} {`)
      expect(start, `${key} has a rule`).toBeGreaterThanOrEqual(0)
      const block = css.slice(start, css.indexOf('}', start))
      const decl = block.indexOf(`font-size: ${value};`)
      expect(decl, `${key} declares font-size: ${value}`).toBeGreaterThan(0)
      expect(block.slice(0, decl).trimEnd().endsWith('*/'), `${key}: a comment on the line above its size`).toBe(true)
    }
  })
})
