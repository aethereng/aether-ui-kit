import { describe, it, expect } from 'vitest'
import { declared, stylesOf } from './sfcRules'
import { kitSheet } from './kitSheet'

/* The danger tone is its own token, `--aether-tone-danger`, and Callout, CopyButton and RecordTable
 * draw their failures in it. Button's and Badge's danger looks read `--aether-rose`, the hue beneath
 * it, so a host that set the tone apart from its rose still drew those two in its rose; and
 * PropertyEditor drew its error line in `--aether-warm`, the primary action's colour. Button and Badge
 * look the same by default, since the kit defines `--aether-tone-danger` as `var(--aether-rose)`; the
 * error line moves from the warm to the danger tone.
 *
 * jsdom resolves no var(), so this reads the rules. The population is every rule whose selector names
 * a danger look, an error line or an invalid look, in ui-kit.css and in Badge's and TextField's own
 * sheets, so a new one is held without this file changing. */
function sharedSheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = kitSheet()
  document.head.append(el)
  return el.sheet!
}

function dangerRules(sheet: CSSStyleSheet): CSSStyleRule[] {
  const flat = (rules: CSSRuleList): CSSRule[] =>
    Array.from(rules).flatMap((r) => (r instanceof CSSMediaRule ? flat(r.cssRules) : [r]))
  return flat(sheet.cssRules).filter(
    (r): r is CSSStyleRule => r instanceof CSSStyleRule && /--danger\b|__error\b|--invalid\b/.test(r.selectorText),
  )
}

/* The hues a danger look must not read directly. `--aether-warm-ink`, the words on a filled badge, is
   not among them. */
const HUES = /var\(--aether-(rose|rose-wash|warm)\)/

const SHEETS = {
  'ui-kit.css': sharedSheet,
  'Badge.vue': () => stylesOf('controls/vue/Badge.vue'),
  'TextField.vue': () => stylesOf('controls/vue/TextField.vue'),
}

describe('every danger look and error line reads the danger tone, not a hue', () => {
  for (const [name, load] of Object.entries(SHEETS)) {
    it(`${name}`, () => {
      const rules = dangerRules(load())
      expect(rules.length, `${name} has danger rules to read`).toBeGreaterThan(0)
      const values = rules.flatMap((r) => Array.from(r.style).map((p) => `${r.selectorText} { ${p}: ${r.style.getPropertyValue(p)} }`))
      expect(values.filter((v) => HUES.test(v))).toEqual([])
      expect(values.some((v) => v.includes('var(--aether-tone-danger)'))).toBe(true)
    })
  }

  it('draws PropertyEditor’s error line in the danger tone', () => {
    expect(declared(sharedSheet(), '.aether-property-editor__error')['color']).toBe('var(--aether-tone-danger)')
  })
})
