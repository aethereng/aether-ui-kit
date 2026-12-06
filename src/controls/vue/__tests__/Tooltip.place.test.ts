import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'vue/compiler-sfc'

/* Where a tip goes when its side has no room. jsdom has no layout and no anchor positioning, so this
 * reads the rule. The measure is in Chrome, from the gallery: a hint placed right of a full-width row
 * chip at 360px wide was drawn over the chip, covering its count, with only the two flips, and below
 * the chip once the crossing axis was tried. */
function fallbacks(): string[] {
  const { descriptor } = parse(readFileSync(resolve(__dirname, '../Tooltip.vue'), 'utf8'))
  const css = descriptor.styles.map((s) => s.content).join('\n')
  const all = [...css.matchAll(/position-try-fallbacks:\s*([^;]+);/g)]
  expect(all, 'one position-try-fallbacks in Tooltip.vue').toHaveLength(1)
  return all[0]![1]!.split(',').map((s) => s.trim())
}

describe('a tip with no room on its side', () => {
  it('tries the other side, then the crossing axis', () => {
    expect(fallbacks()).toEqual(['flip-block', 'flip-inline', 'flip-start', 'flip-start flip-block'])
  })
})
