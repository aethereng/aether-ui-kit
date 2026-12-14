// @vitest-environment node
// Chip's tone at rest, its count first and its per-option hook, mounted live in a browser: a toned chip's edge and count
// at rest, a command chip's too, a plain chip's left as they were, and the count drawn before the label. See
// browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** Count chips of a refused model as commands, their count first; and a toggle row with a toned chip and a plain one. */
const ENTRY = `
import { createApp, h } from 'vue'
import Chip from '${partPath('Chip.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 20px; display: grid; gap: 12px' }, [
    h(Chip, { id: 'counts', command: true, countFirst: true, options: [
      { value: 'joint', label: 'joint', count: 1, tone: 'danger' },
      { value: 'member', label: 'member', count: 1200, tone: 'warning' },
    ] }),
    h(Chip, { id: 'filters', modelValue: undefined, options: [
      { value: 'failed', label: 'Failed', count: 4, tone: 'danger' },
      { value: 'all', label: 'All', count: 9 },
    ] }),
  ]),
}).mount('#app')
`
/** The chips in the page's order, named by their options' values. */
const NAMES = ['joint', 'member', 'failed', 'all']
type Read = {
  chips: Record<
    string,
    { value?: string; edge: string; count: string; order: string[]; countLeft: number; labelLeft: number; weight: string; countWeight: string }
  >
  tones: Record<string, string>
}

describe("Chip's tone at rest and count first, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-chip'), async (page) => {
      const chips = (await page.evaluate(`Object.fromEntries([...document.querySelectorAll('.aether-chip')].map((b, i) => {
        const n = b.querySelector('.n'), words = [...b.children].find((e) => !e.classList.contains('n'))
        return [${JSON.stringify(NAMES)}[i], { value: b.dataset.value, edge: getComputedStyle(b).borderTopColor, count: getComputedStyle(n).color, order: [...b.children].map((e) => e.textContent),
          countLeft: n.getBoundingClientRect().left, labelLeft: words.getBoundingClientRect().left,
          weight: getComputedStyle(words).fontWeight, countWeight: getComputedStyle(n).fontWeight }]
      }))`)) as Read['chips']
      const tones = (await page.evaluate(`(() => {
        const p = document.createElement('i'); document.body.append(p)
        const read = (v) => { p.style.color = v; return getComputedStyle(p).color }
        return { danger: read('var(--aether-tone-danger)'), warning: read('var(--aether-tone-warning)'), line: read('var(--aether-line-strong)'), soft: read('var(--aether-ink-soft)'),
          dangerCount: read('color-mix(in srgb, var(--aether-tone-danger) var(--aether-badge-bare-share), var(--aether-ink))'),
          strong: (() => { p.style.fontWeight = 'var(--aether-weight-strong)'; return getComputedStyle(p).fontWeight })() }
      })()`)) as Read['tones']
      return { chips, tones }
    })
  }, 90_000)

  it('carries each option value on its button', () => {
    expect(Object.keys(read.chips)).toEqual(NAMES)
    expect(Object.values(read.chips).map((c) => c.value)).toEqual(NAMES)
  })

  it('edges a toned chip in its tone at rest, a command chip too, and draws its count in the tone', () => {
    expect(read.chips.joint!.edge).toBe(read.tones.danger)
    expect(read.chips.member!.edge).toBe(read.tones.warning)
    expect(read.chips.failed!.edge).toBe(read.tones.danger)
    expect(read.chips.joint!.count).toBe(read.tones.dangerCount)
  })

  it('leaves a chip with no tone in the line and the ink-soft', () => {
    expect(read.chips.all!.edge).toBe(read.tones.line)
    expect(read.chips.all!.count).toBe(read.tones.soft)
  })

  it('sets the words of a toned chip with a count in the strong weight, as its count is', () => {
    expect(read.tones.strong).toBe('600')
    for (const name of ['joint', 'member', 'failed']) {
      expect(read.chips[name]!.weight).toBe(read.tones.strong)
      expect(read.chips[name]!.countWeight).toBe(read.tones.strong)
    }
  })

  it("leaves the words of a chip with no tone at the pill's own weight", () => {
    expect(read.chips.all!.weight).toBe('500')
  })

  it('draws the count before the label with countFirst, grouped, and after it without', () => {
    expect(read.chips.member!.order).toEqual([(1200).toLocaleString(), 'member'])
    expect(read.chips.joint!.countLeft).toBeLessThan(read.chips.joint!.labelLeft)
    expect(read.chips.failed!.order).toEqual(['Failed', '4'])
    expect(read.chips.failed!.countLeft).toBeGreaterThan(read.chips.failed!.labelLeft)
  })
})
