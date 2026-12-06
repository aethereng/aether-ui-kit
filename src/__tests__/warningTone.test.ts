import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { stylesOf } from './sfcRules'

/* The warning tone is its own token. A host whose `--aether-warm` is its brand colour, the primary
 * action's fill, sets `--aether-tone-warning` apart from it, and every warning look must follow that
 * token: Button's and Badge's warnings were drawn in `--aether-warm`, so a host that set the two apart
 * still drew its warnings in its brand colour. The default is unchanged, since the kit defines
 * `--aether-tone-warning` as `var(--aether-warm)`.
 *
 * jsdom resolves no var(), so this reads the rules. The population is every rule whose selector names
 * a warning look, in ui-kit.css and in Badge's own sheet, so a new warning rule is held without this
 * file changing. */
function sharedSheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = readFileSync(resolve(__dirname, '../styles/ui-kit.css'), 'utf8')
  document.head.append(el)
  return el.sheet!
}

function warningRules(sheet: CSSStyleSheet): CSSStyleRule[] {
  const flat = (rules: CSSRuleList): CSSRule[] =>
    Array.from(rules).flatMap((r) => (r instanceof CSSMediaRule ? flat(r.cssRules) : [r]))
  return flat(sheet.cssRules).filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && /--warning\b/.test(r.selectorText))
}

const SHEETS = { 'ui-kit.css': sharedSheet, 'Badge.vue': () => stylesOf('controls/vue/Badge.vue') }

describe('every warning look reads the warning tone, not the primary action’s warm', () => {
  for (const [name, load] of Object.entries(SHEETS)) {
    it(`${name}`, () => {
      const rules = warningRules(load())
      expect(rules.length, `${name} has warning rules to read`).toBeGreaterThan(0)
      const values = rules.flatMap((r) => Array.from(r.style).map((p) => `${r.selectorText} { ${p}: ${r.style.getPropertyValue(p)} }`))
      expect(values.filter((v) => v.includes('var(--aether-warm)'))).toEqual([])
      expect(values.some((v) => v.includes('var(--aether-tone-warning)'))).toBe(true)
    })
  }

  it('mixes the warning wash from the warning tone', () => {
    const css = readFileSync(resolve(__dirname, '../styles/ui-kit.css'), 'utf8')
    const wash = /--aether-tone-warning-wash:\s*([^;]+);/.exec(css)?.[1]
    expect(wash).toContain('var(--aether-tone-warning)')
    expect(wash).not.toContain('var(--aether-warm)')
  })
})
