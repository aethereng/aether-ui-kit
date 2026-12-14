// @vitest-environment node
// A row of chips, mounted live in a browser: pill Chips, Badges and a Button in one `.aether-chip-row` wrap to three
// lines, one of pills, one of Badges alone and one holding the Button, and each line is a button tall with its items
// mid-line. A pill Chip group outside a row keeps lines of the pill's height. See browserPage.ts for why this runs in
// Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Chip from '${partPath('Chip.vue')}'
import Badge from '${partPath('Badge.vue')}'
import Button from '${partPath('Button.vue')}'
const OPTIONS = [{ value: 'joint', label: 'joint', count: 1, tone: 'danger', hint: 'Select the joint' }, { value: 'member', label: 'member', count: 2 }]
createApp({
  render: () => h('div', { style: 'padding: 20px; display: grid; gap: 16px; width: 170px; align-items: start' }, [
    h('div', { id: 'row', class: 'aether-chip-row' }, [
      h(Chip, { command: true, countFirst: true, options: OPTIONS }),
      h(Badge, { tone: 'danger' }, () => 'Refused 3'),
      h(Badge, { tone: 'warning' }, () => 'Held 2'),
      h(Button, { id: 'button', label: 'Show the list' }),
    ]),
    h(Chip, { id: 'plain', command: true, countFirst: true, options: OPTIONS }),
  ]),
}).mount('#app')
`
type Box = { top: number; mid: number }
type Read = { row: number; items: Box[]; button: number; gap: number; pill: number; plain: number }

describe('A row of chips, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-badge'), async (page) =>
      (await page.evaluate(`(() => {
        const row = document.getElementById('row'), top = row.getBoundingClientRect().top
        const items = [...row.querySelectorAll('.aether-chip, .aether-badge, .aether-button')].map((e) => {
          const r = e.getBoundingClientRect(); return { top: r.top - top, mid: r.top + r.height / 2 - top }
        })
        return { row: row.getBoundingClientRect().height, items, button: document.getElementById('button').getBoundingClientRect().height,
          gap: parseFloat(getComputedStyle(row).rowGap), pill: document.querySelector('#plain .aether-chip').getBoundingClientRect().height,
          plain: document.getElementById('plain').getBoundingClientRect().height }
      })()`)) as Read,
    )
  }, 90_000)

  it('wraps two pills, two Badges and a Button to three lines', () => {
    expect(read.items).toHaveLength(5)
    const lines = read.items.map((i) => Math.round((i.mid - read.button / 2) / (read.button + read.gap)) || 0)
    expect(lines).toEqual([0, 0, 1, 1, 2])
  })

  it('stands each line a button tall with its items mid-line, a line of Badges alone too', () => {
    expect(read.gap).toBeGreaterThan(0)
    expect(read.row).toBeCloseTo(3 * read.button + 2 * read.gap, 0)
    const mids = [0, 0, 1, 1, 2].map((k) => read.button / 2 + k * (read.button + read.gap))
    read.items.forEach((i, n) => expect(i.mid, String(n)).toBeCloseTo(mids[n]!, 0))
  })

  it('leaves a pill Chip group outside a row in lines of the pill height', () => {
    expect(read.pill).toBeLessThan(read.button)
    expect(read.plain).toBeCloseTo(read.pill, 0)
  })
})
