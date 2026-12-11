import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ENTRY, STYLES, kitParts, kitSheet } from './kitSheet'

/* The shared stylesheet is an entry (ui-kit.css, the package's ./styles export) and the parts it
 * @imports. The seams this holds: a part file in src/styles that the entry does not import ships
 * in the package and never reaches a page; and the touch block must stay last, because a rule in
 * `@media (pointer: coarse)` wins only by coming later (its own comment says why). */
describe('the shared stylesheet parts', () => {
  const parts = kitParts()

  it('imports every part file in src/styles exactly once', () => {
    const onDisk = readdirSync(STYLES)
      .filter((f) => f.endsWith('.css') && f !== 'ui-kit.css')
      .sort()
    expect([...parts].sort()).toEqual(onDisk)
    expect(new Set(parts).size).toBe(parts.length)
  })

  it('holds nothing in the entry but its header comment and the imports', () => {
    const rest = readFileSync(ENTRY, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((l) => l.trim() && !l.startsWith("@import './"))
    expect(rest).toEqual([])
  })

  it('imports the touch block last', () => {
    expect(parts.at(-1)).toBe('touch.css')
    expect(kitSheet().lastIndexOf('@media (pointer: coarse)')).toBeGreaterThan(
      kitSheet().lastIndexOf('/* ---- Scrollbars, kit-wide ----'),
    )
  })

  it('flattens to a sheet with no @import left', () => {
    expect(kitSheet()).not.toMatch(/@import/)
    expect(kitSheet()).toMatch(/^\/\* @aether\/ui-kit/)
  })
})
