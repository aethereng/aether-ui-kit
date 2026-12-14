import { describe, it, expect } from 'vitest'
import { declared } from '../../../__tests__/sfcRules'
import { kitSheet } from '../../../__tests__/kitSheet'

/* A row of Buttons inside an .aether-button-group is drawn as the joined RadioGroup's strip: the group
 * carries the one border, corner and shadow, and a Button inside carries only the faint line after it.
 * jsdom lays nothing out, so this reads the rules; the drawn strip is the gallery's Button example. */

function sheet(): CSSStyleSheet {
  const el = document.createElement('style')
  el.textContent = kitSheet()
  document.head.append(el)
  return el.sheet!
}

/** The declarations that draw a strip's box: its edge, corner, clip, shadow and height. */
function box(rule: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(rule).filter(([name]) =>
      /^(border|overflow|box-shadow|box-sizing|min-height)/.test(name),
    ),
  )
}

describe('a joined row of Buttons', () => {
  const s = sheet()

  it('draws the box the joined RadioGroup draws', () => {
    const strip = box(declared(s, '.aether-radiogroup--joined'))
    expect(Object.keys(strip).length).toBeGreaterThan(4)
    expect(box(declared(s, '.aether-button-group'))).toEqual(strip)
  })

  it('gives a Button inside no edge of its own but the faint line after it', () => {
    const inside = declared(s, '.aether-button-group > .aether-button')
    expect(inside['border-top-width']).toBe('0px')
    expect(inside['border-right']).toBe('1px solid var(--aether-line)')
    expect(inside['box-shadow']).toBe('none')
  })

  it('leaves a Button standing alone with its own edge and corner', () => {
    const alone = declared(s, '.aether-button')
    expect(alone['border']).toBe('1px solid var(--aether-line-strong)')
    expect(alone['border-radius']).toBe('var(--aether-radius)')
  })

  it("draws an icon alone at the tool group's size, and one in a Button standing alone at the kit's icon size", () => {
    const tool = declared(
      s,
      '.aether-button-group > .aether-button--icon-only .aether-button__icon svg',
    )
    expect(tool.width).toBe('var(--aether-icon-size-tool)')
    expect(declared(s, '.aether-button__icon svg').width).toBe('var(--aether-icon-size)')
  })

  it('rings a focused Button inside, where the clip would hide a ring outside', () => {
    expect(
      declared(s, '.aether-button-group > .aether-button:focus-visible')['outline-offset'],
    ).toBe('-2px')
    expect(declared(s, '.aether-button:focus-visible')['outline-offset']).toBe('2px')
  })
})
