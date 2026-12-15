import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import { stylesOf } from '../../../__tests__/sfcRules'
import { kitSheet as kitCss } from '../../../__tests__/kitSheet'

/* Every one-line field draws one height: --aether-field-height (ui-kit.css), 32px for a mouse and the
 * touch floor under a coarse pointer. Each part reads that token as the min-height of the box it draws
 * and sets no padding above or below its words, so nothing but a label inside the box or larger text
 * makes it taller. jsdom has no layout, so these read the rules; the drawn heights were measured in a
 * real Chrome in the round that set them. */

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const TOKEN = 'var(--aether-field-height)'

function kitSheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = kitCss()
  document.head.append(el)
  return el.sheet!
}

/** The text of every rule listing `selector`, inside `@media <media>` when given. */
function ruleText(sheet: CSSStyleSheet, selector: string, media?: string): string {
  let rules: CSSRule[] = Array.from(sheet.cssRules)
  if (media !== undefined) {
    rules = rules
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText === media)
      .flatMap((b) => Array.from(b.cssRules))
  }
  const found = rules.filter(
    (r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText.split(',').some((s) => s.trim() === selector),
  )
  if (!found.length) throw new Error(`no rule lists ${selector}${media ? ` in @media ${media}` : ''}`)
  return found.map((r) => r.cssText).join('\n')
}

/** The value of one declaration in a rule's text, the last one if it is stated twice. */
function value(text: string, prop: string): string | undefined {
  const all = [...text.matchAll(new RegExp(`(?:^|[\\s{;])${prop}\\s*:\\s*([^;}]+)`, 'g'))]
  return all.at(-1)?.[1]?.trim()
}

/* The box each field part draws, in its own sheet. */
const PARTS: Record<string, { file: string; box: string; vertical: string; text: string; edge?: string }> = {
  TextField: {
    file: 'controls/vue/TextField.vue',
    box: 'input.aether-textfield',
    vertical: 'padding-block',
    text: '.aether-textfield',
    // the corner and line are on the rule the one-line field shares with the multi-line one
    edge: '.aether-textfield',
  },
  Select: { file: 'controls/vue/Select.vue', box: '.aether-select', vertical: 'padding', text: '.aether-select' },
  NumberField: { file: 'controls/vue/NumberField.vue', box: '.aether-numberfield', vertical: 'padding', text: ".aether-numberfield input[type='number']" },
  DateField: { file: 'controls/vue/DateField.vue', box: '.aether-datefield', vertical: 'padding', text: '.aether-datefield__input' },
}

describe('one-line fields: one height, from one value', () => {
  it('names every part whose template draws a one-line field', () => {
    // The population, read from the templates: a text, number, date or search input, or a list.
    const drawn = readdirSync(resolve(SRC, 'controls/vue'))
      .filter((f) => f.endsWith('.vue'))
      .filter((f) => {
        const tpl = parse(readFileSync(resolve(SRC, 'controls/vue', f), 'utf8')).descriptor.template?.content ?? ''
        return /type="(text|number|date|search)"/.test(tpl) || /<select\b/.test(tpl)
      })
      .map((f) => f.replace(/\.vue$/, ''))
      .sort()
    expect(drawn).toEqual([...Object.keys(PARTS), 'SearchField'].sort())
  })

  it('sets the token to 32px for a mouse', () => {
    expect(value(ruleText(kitSheet(), ':root'), '--aether-field-height')).toBe('32px')
  })

  it('makes it the touch floor under a coarse pointer', () => {
    expect(value(ruleText(kitSheet(), ':root', '(pointer: coarse)'), '--aether-field-height')).toBe('var(--aether-touch)')
  })

  for (const [name, part] of Object.entries(PARTS)) {
    it(`${name} draws its box at the token, with no padding above or below its words`, () => {
      const text = ruleText(stylesOf(part.file), part.box)
      expect(value(text, 'min-height')).toBe(TOKEN)
      expect(parseFloat(value(text, part.vertical)?.split(/\s+/)[0] ?? 'NaN')).toBe(0)
    })
  }

  it('sets the fields’ text to 13.5px for a mouse and 16px under a coarse pointer, where iOS zooms below it', () => {
    expect(value(ruleText(kitSheet(), ':root'), '--aether-field-font-size')).toBe('13.5px')
    expect(value(ruleText(kitSheet(), ':root', '(pointer: coarse)'), '--aether-field-font-size')).toBe('16px')
  })

  for (const [name, part] of Object.entries(PARTS)) {
    it(`${name} writes its text at the token`, () => {
      expect(value(ruleText(stylesOf(part.file), part.text), 'font-size')).toBe('var(--aether-field-font-size)')
    })
  }

  it('sets the fields’ corner at the control step of the corner scale', () => {
    expect(value(ruleText(kitSheet(), ':root'), '--aether-field-radius')).toBe('var(--aether-radius)')
  })

  for (const [name, part] of Object.entries(PARTS)) {
    it(`${name} rounds its box at the corner token, inside the strong line`, () => {
      const text = ruleText(stylesOf(part.file), part.edge ?? part.box)
      expect(value(text, 'border-radius')).toBe('var(--aether-field-radius)')
      expect(value(text, 'border')).toBe('1px solid var(--aether-line-strong)')
    })
  }

  it('SearchField draws its box at the token (its sheet is ui-kit.css)', () => {
    const text = ruleText(kitSheet(), '.aether-search input')
    expect(value(text, 'min-height')).toBe(TOKEN)
    expect(parseFloat(value(text, 'padding')?.split(/\s+/)[0] ?? 'NaN')).toBe(0)
  })

  it('leaves no fixed touch height on a field box in the coarse block', () => {
    const coarse = Array.from(kitSheet().cssRules)
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText === '(pointer: coarse)')
      .flatMap((b) => Array.from(b.cssRules))
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && /min-height/.test(r.cssText))
      .flatMap((r) => r.selectorText.split(',').map((s) => s.trim()))
    for (const s of coarse) expect(s).not.toMatch(/aether-search input|aether-property-editor__field (input|select)/)
  })

  it('Select sets its words on the middle of the box the base appearance draws', () => {
    const sheet = stylesOf('controls/vue/Select.vue')
    const supports = Array.from(sheet.cssRules).find((r): r is CSSSupportsRule => r instanceof CSSSupportsRule)
    const rule = Array.from(supports?.cssRules ?? []).find(
      (r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === '.aether-select',
    )
    expect(rule && value(rule.cssText, 'align-items')).toBe('center')
  })
})

describe('the record parts draw their boxes at the same token', () => {
  const field = readFileSync(resolve(SRC, 'records/vue/RecordField.vue'), 'utf8')
  const style = parse(field).descriptor.styles.map((s) => s.content).join('\n')
  /** The body of the rule whose selector list is exactly `selector`, read from the source text. */
  const body = (selector: string): string => {
    const at = style.indexOf(`${selector} {`)
    if (at < 0) throw new Error(`no rule ${selector}`)
    return style.slice(at, style.indexOf('}', at))
  }

  it('RecordField: the input inside a bordered box is the token less that border', () => {
    expect(value(body('.aether-record-field__box :deep(.aether-textfield)'), 'min-height')).toBe('calc(var(--aether-field-height) - 2px)')
  })

  it('RecordField: its box has the fields’ corner and line, and shows focus as they do', () => {
    const box = body('.aether-record-field__box')
    expect(value(box, 'border-radius')).toBe('var(--aether-field-radius)')
    expect(value(box, 'border')).toBe('1px solid var(--aether-line-strong)')
    expect(value(body('.aether-record-field__box:focus-within'), 'border-color')).toBe('var(--aether-ink-soft)')
  })

  it('RecordField: its lists and buttons, and a flag beside a field, stand at the token', () => {
    expect(value(body('.aether-record-field :deep(.aether-button),\n.aether-record-field :deep(.aether-select)'), 'min-height')).toBe(TOKEN)
    expect(value(body('.aether-record-field__flag'), 'min-height')).toBe(TOKEN)
  })

  it('RecordTable states no height of its own on the fields it draws', () => {
    const table = parse(readFileSync(resolve(SRC, 'records/vue/RecordTable.vue'), 'utf8')).descriptor.styles.map((s) => s.content).join('\n')
    expect(table).not.toMatch(/aether-(textfield|select)[^{]*\{[^}]*(min-)?height/)
  })
})
