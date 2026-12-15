import { describe, it, expect, afterEach } from 'vitest'
import { globSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mount, type VueWrapper } from '@vue/test-utils'
import { stylesOf } from './sfcRules'
import Button from '../controls/vue/Button.vue'
import Checkbox from '../controls/vue/Checkbox.vue'
import Chip from '../controls/vue/Chip.vue'
import CopyButton from '../controls/vue/CopyButton.vue'
import Disclosure from '../controls/vue/Disclosure.vue'
import Player from '../controls/vue/Player.vue'
import RadioGroup from '../controls/vue/RadioGroup.vue'
import Switch from '../controls/vue/Switch.vue'
import { kitSheet } from './kitSheet'

/* What a finger gets while it holds a part down. A touch browser paints its own tap colour over
 * whatever is touched (Chrome's is a semi-transparent blue rectangle); ui-kit.css clears it once at
 * the root and gives every part a finger can press one pressed look in its place: --aether-press
 * painted over the part's background. jsdom has no :active and no paint, so these read the rule and
 * ask the selector engine which rendered parts it reaches; the drawn look was measured in Chrome. */

const SHEET = kitSheet()

function styleRules(): CSSStyleRule[] {
  const el = document.createElement('style')
  el.textContent = SHEET
  document.head.append(el)
  const out: CSSStyleRule[] = []
  const walk = (rules: CSSRuleList) => {
    for (const r of Array.from(rules)) {
      if (r instanceof CSSStyleRule) out.push(r)
      else if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules)
    }
  }
  walk(el.sheet!.cssRules)
  el.remove()
  return out
}

/** The rules that paint the pressed look, read from the sheet. */
const pressRules = () =>
  styleRules().filter((r) =>
    r.style.getPropertyValue('background-image').includes('--aether-press'),
  )

const mounted: VueWrapper[] = []
const keep = <T extends VueWrapper>(w: T): T => (mounted.push(w), w)
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

/** The elements a press rule draws on while `held` is held down. A browser makes the held element
 *  and every ancestor of it :active, so they take a class standing in for :active while the rules'
 *  selectors are asked which elements they reach. */
function drawnWhileHeld(held: Element): Element[] {
  const marked: Element[] = []
  for (let e: Element | null = held; e; e = e.parentElement) {
    e.classList.add('x-held')
    marked.push(e)
  }
  const sels = pressRules().map((r) => r.selectorText.replace(/:active\b/g, '.x-held'))
  const out = sels.flatMap((s) => Array.from(document.querySelectorAll(s)))
  marked.forEach((e) => e.classList.remove('x-held'))
  return out
}

/** Whether a press rule would draw on `el` were it held down. */
const pressed = (el: Element): boolean => drawnWhileHeld(el).includes(el)

describe('a press', () => {
  it('clears the browser’s tap colour once, at the root, for every part to inherit', () => {
    // jsdom's CSSOM drops the prefixed property, so this reads the sheet's text, comments removed
    const code = SHEET.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(code.match(/tap-highlight-color/g)).toHaveLength(1)
    expect(code).toMatch(/(^|\})\s*:root\s*\{\s*-webkit-tap-highlight-color:\s*transparent;\s*\}/)
    const parts = globSync('src/**/*.vue', {
      cwd: resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
    })
    expect(parts.length).toBeGreaterThan(30)
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
    expect(
      parts.filter((f) => readFileSync(resolve(root, f), 'utf8').includes('tap-highlight-color')),
    ).toEqual([])
  })

  it('is two rules, the parts’ own and Disclosure’s head, drawn while held, that change no size and move nothing', () => {
    const rules = pressRules()
    expect(rules).toHaveLength(2)
    for (const rule of rules) {
      expect(rule.selectorText).toMatch(/:active/)
      expect(Array.from(rule.style)).toEqual(['background-image'])
      expect(rule.style.getPropertyValue('background-image')).toBe(
        'linear-gradient(var(--aether-press), var(--aether-press))',
      )
    }
  })

  it('tints Disclosure’s whole head while its toggle is held, and the toggle not at all', () => {
    const disc = keep(
      mount(Disclosure, {
        props: { label: 'More' },
        slots: {
          default: '<p>body</p>',
          aside: '<button type="button" class="aether-button">Act</button><a href="#x">Jump</a>',
        },
        attachTo: document.body,
      }),
    )
    const head = disc.get('.aether-disclosure__head').element
    const toggle = disc.get('.aether-disclosure__toggle').element
    const label = disc.get('.aether-disclosure__label').element
    const act = disc.get('.aether-button').element
    expect(drawnWhileHeld(toggle)).toEqual([head])
    // a finger lands on the words inside the toggle as often as on the toggle itself
    expect(drawnWhileHeld(label)).toEqual([head])
    // a press on the aside's own button draws on that button and leaves the head
    expect(drawnWhileHeld(act)).toEqual([act])
    expect(drawnWhileHeld(disc.get('a').element)).toEqual([])
    const off = keep(
      mount(Disclosure, { props: { label: 'More', disabled: true }, attachTo: document.body }),
    )
    expect(drawnWhileHeld(off.get('.aether-disclosure__toggle').element)).toEqual([])
  })

  it('gives RecordTable’s id a rounded tint with room round its letters, and moves nothing', async () => {
    const sheet = stylesOf('records/vue/RecordTable.vue')
    const RecordTable = (await import('../records/vue/RecordTable.vue')).default
    const { PARTS, UNITS, row } = await import('../records/core/__tests__/toy')
    const table = keep(
      mount(RecordTable, {
        props: {
          kind: PARTS,
          rows: [row('p1', { size: 0.01 })],
          units: UNITS,
          run: () => null,
          optionsOf: () => [],
          // the app listens for `open`, so each id is a button that opens its record
          onOpen: () => {},
        },
        attachTo: document.body,
      }),
    )
    const id = table.get('.aether-record-table__open').element
    expect(pressed(id)).toBe(true)
    const rule = Array.from(sheet.cssRules).find(
      (r): r is CSSStyleRule =>
        r instanceof CSSStyleRule && r.selectorText === '.aether-record-table__open',
    )
    expect(rule, 'precondition: the sheet has the id’s rule').toBeDefined()
    const px = (p: string) => parseFloat(rule!.style.getPropertyValue(p))
    for (const side of ['top', 'right', 'bottom', 'left']) {
      // the tint is painted over the padding, so room round the letters is padding
      expect(px(`padding-${side}`), side).toBeGreaterThan(0)
      // and the margin takes it back, so neither the letters nor the row move
      expect(px(`margin-${side}`), side).toBe(-px(`padding-${side}`))
    }
    expect(px('padding-left')).toBeGreaterThan(px('padding-top'))
    // jsdom keeps the shorthand whole
    expect(px('border-radius')).toBeGreaterThan(0)
    sheet.ownerNode?.remove()
  })

  it('takes its tint from one token, set at the root', () => {
    const root = styleRules().filter(
      (r) => r.selectorText === ':root' && r.style.getPropertyValue('--aether-press'),
    )
    // jsdom writes the value lowercased and without the space after each comma
    const tint = (r: CSSStyleRule) =>
      r.style
        .getPropertyValue('--aether-press')
        .trim()
        .toLowerCase()
        .replace(/\s*,\s*/g, ', ')
    expect(root.map(tint)).toEqual(['color-mix(in srgb, currentcolor 16%, transparent)'])
  })

  it('reaches every tone of Button, and no disabled one', () => {
    for (const tone of [undefined, 'primary', 'warning', 'danger'] as const) {
      const w = keep(mount(Button, { props: { label: 'Go', tone }, attachTo: document.body }))
      expect(pressed(w.element), String(tone)).toBe(true)
    }
    const off = keep(
      mount(Button, { props: { label: 'Go', disabled: true }, attachTo: document.body }),
    )
    expect(pressed(off.element)).toBe(false)
  })

  it('reaches Chip, RadioGroup’s options, Switch, Disclosure’s head, CopyButton and Player’s buttons', () => {
    const opts = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ]
    const chip = keep(
      mount(Chip, {
        props: { options: opts, modelValue: new Set(['a']) },
        attachTo: document.body,
      }),
    )
    const radio = keep(
      mount(RadioGroup, {
        props: { options: opts, modelValue: 'a', ariaLabel: 'Kind' },
        attachTo: document.body,
      }),
    )
    const dots = keep(
      mount(RadioGroup, {
        props: { options: opts, modelValue: 'a', ariaLabel: 'Page', variant: 'dots' },
        attachTo: document.body,
      }),
    )
    const sw = keep(mount(Switch, { props: { modelValue: false }, attachTo: document.body }))
    const disc = keep(
      mount(Disclosure, {
        props: { label: 'More' },
        slots: { default: '<p>body</p>' },
        attachTo: document.body,
      }),
    )
    const copy = keep(
      mount(CopyButton, { props: { words: 'x', label: 'Copy' }, attachTo: document.body }),
    )
    const player = keep(
      mount(Player, {
        props: { current: 5, duration: 20, playing: false },
        attachTo: document.body,
      }),
    )
    const parts: [string, Element[]][] = [
      ['Chip', chip.findAll('button').map((b) => b.element)],
      ['RadioGroup', radio.findAll('button').map((b) => b.element)],
      ['RadioGroup dots', dots.findAll('button').map((b) => b.element)],
      ['Switch', [sw.element]],
      ['CopyButton', [copy.find('button').element]],
      ['Player', player.findAll('button').map((b) => b.element)],
    ]
    for (const [name, els] of parts) {
      expect(els.length, `${name} rendered no button`).toBeGreaterThan(0)
      for (const el of els) expect(pressed(el), `${name}: ${el.outerHTML.slice(0, 80)}`).toBe(true)
    }
    expect(drawnWhileHeld(disc.get('button').element)).toEqual([
      disc.get('.aether-disclosure__head').element,
    ])
  })

  it('leaves Checkbox its own pressed look, and the slider and fields theirs', () => {
    const cb = keep(
      mount(Checkbox, { props: { modelValue: false, label: 'Tick' }, attachTo: document.body }),
    )
    expect(pressed(cb.element)).toBe(false)
    const player = keep(
      mount(Player, {
        props: { current: 5, duration: 20, playing: false },
        attachTo: document.body,
      }),
    )
    expect(pressed(player.find('input[type="range"]').element)).toBe(false)
  })
})

/* A hover look stays on a touch screen: the browser moves its pointer to where the finger lifted and
 * keeps :hover there until the next touch elsewhere, so a pressed button kept its hover fill. Every
 * :hover rule the kit ships, and the gallery's own, sits inside @media (hover: hover), where the
 * primary pointer can hover. */
describe('a hover look', () => {
  const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..')

  /** The :hover selectors of a sheet that sit outside @media (hover: hover). */
  function ungated(sheet: CSSStyleSheet): string[] {
    const out: string[] = []
    const walk = (rules: CSSRuleList, gated: boolean) => {
      for (const r of Array.from(rules)) {
        if (r instanceof CSSStyleRule) {
          if (!gated && r.selectorText.includes(':hover')) out.push(r.selectorText)
        } else if (r instanceof CSSMediaRule)
          walk(r.cssRules, gated || r.media.mediaText.includes('(hover: hover)'))
        else if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules, gated)
      }
    }
    walk(sheet.cssRules, false)
    return out
  }
  const sheetOf = (css: string): CSSStyleSheet => {
    const el = document.createElement('style')
    el.textContent = css
    document.head.append(el)
    return el.sheet!
  }

  it('is drawn only where a pointer can hover, in every sheet', () => {
    const parts = globSync('**/*.vue', { cwd: SRC }).filter((f) => !f.includes('__tests__'))
    expect(parts.length).toBeGreaterThan(30)
    const found: Record<string, string[]> = { 'styles/ui-kit.css': ungated(sheetOf(SHEET)) }
    let read = 0
    for (const f of parts) {
      const sheet = stylesOf(f)
      found[f] = ungated(sheet)
      read += sheet.cssRules.length
    }
    expect(read, 'no component rule read').toBeGreaterThan(100)
    expect(Object.entries(found).filter(([, s]) => s.length)).toEqual([])
  })

  it('would be caught outside the media block, and passes inside it', () => {
    expect(ungated(sheetOf(`${SHEET}\n.aether-chip:hover { color: red; }`))).toEqual([
      '.aether-chip:hover',
    ])
    expect(
      ungated(sheetOf(`${SHEET}\n@media (hover: hover) { .aether-chip:hover { color: red; } }`)),
    ).toEqual([])
    expect(ungated(sheetOf(`@supports (display: grid) { .x:hover { color: red; } }`))).toEqual([
      '.x:hover',
    ])
  })
})

/* A long press on a part a finger presses selects nothing and opens no callout; what holds words to
 * read or copy stays selectable, and so does RecordTable's id, which names a record as well as
 * opening it. */
describe('a long press', () => {
  const unselectable = () =>
    styleRules().filter((r) => r.style.getPropertyValue('user-select') === 'none')

  it('is one rule, which also stops the callout', () => {
    expect(unselectable()).toHaveLength(1)
    // jsdom's CSSOM drops the prefixed callout, so the rule's own text is read for it
    const code = SHEET.replace(/\/\*[\s\S]*?\*\//g, '')
    const at = code.indexOf('-webkit-touch-callout: none')
    expect(code.match(/touch-callout/g)).toHaveLength(1)
    expect(code.slice(code.lastIndexOf('{', at), at)).toMatch(/user-select: none/)
  })

  it('selects nothing on the pressable parts, and leaves a field and RecordTable’s id selectable', async () => {
    const [rule] = unselectable()
    const off = (el: Element) => el.matches(rule!.selectorText)
    const opts = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ]
    const button = keep(mount(Button, { props: { label: 'Go' }, attachTo: document.body }))
    const cb = keep(
      mount(Checkbox, { props: { modelValue: false, label: 'Tick' }, attachTo: document.body }),
    )
    const sw = keep(mount(Switch, { props: { modelValue: false }, attachTo: document.body }))
    const radio = keep(
      mount(RadioGroup, {
        props: { options: opts, modelValue: 'a', ariaLabel: 'Kind' },
        attachTo: document.body,
      }),
    )
    for (const el of [
      button.element,
      cb.element,
      sw.element,
      ...radio.findAll('button').map((b) => b.element),
    ]) {
      expect(off(el), el.outerHTML.slice(0, 80)).toBe(true)
    }
    const RecordTable = (await import('../records/vue/RecordTable.vue')).default
    const { PARTS, UNITS, row } = await import('../records/core/__tests__/toy')
    const table = keep(
      mount(RecordTable, {
        props: {
          kind: PARTS,
          rows: [row('p1', { size: 0.01 })],
          units: UNITS,
          run: () => null,
          optionsOf: () => [],
          // the app listens for `open`, so each id is a button that opens its record
          onOpen: () => {},
        },
        attachTo: document.body,
      }),
    )
    const id = table.find('.aether-record-table__open')
    expect(id.exists(), 'precondition: the table draws an id that opens its record').toBe(true)
    expect(off(id.element)).toBe(false)
    const fields = table.findAll('input:not([type="checkbox"]), select')
    expect(fields.length, 'precondition: the table draws fields').toBeGreaterThan(0)
    for (const f of fields) expect(off(f.element)).toBe(false)
  })
})
