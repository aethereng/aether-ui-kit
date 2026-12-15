// @vitest-environment node
// Disclosure's chevron, mounted live in a browser: where it stands in the toggle (`chevron`, before the label by default,
// after it with 'end', on the button and the native rendering alike) and how large it draws (--aether-disclosure-chevron-size,
// the triangle's height, whose default draws the 5 by 8 px triangle). See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** Each place on each rendering, quiet and as a card, and two panels in a holder that sets the chevron's size. */
const ENTRY = `
import { createApp, h } from 'vue'
import Disclosure from '${partPath('Disclosure.vue')}'
const body = () => h('p', 'body')
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 400px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px' }, [
    h(Disclosure, { id: 'quiet-start', variant: 'quiet', label: 'Details' }, body),
    h(Disclosure, { id: 'quiet-end', variant: 'quiet', chevron: 'end', label: 'Details' }, body),
    h(Disclosure, { id: 'card-start', label: 'Assumptions', meta: 'three' }, body),
    h(Disclosure, { id: 'card-end', chevron: 'end', label: 'Assumptions', meta: 'three' }, body),
    h(Disclosure, { id: 'native-start', native: true, variant: 'quiet', label: 'Details' }, body),
    h(Disclosure, { id: 'native-end', native: true, variant: 'quiet', chevron: 'end', label: 'Details' }, body),
    h('div', { style: '--aether-disclosure-chevron-size: 16px' }, [
      h(Disclosure, { id: 'sized', variant: 'quiet', label: 'Details' }, body),
      h(Disclosure, { id: 'sized-native', native: true, label: 'Details' }, body),
    ]),
  ]),
}).mount('#app')
`
const IDS = ['quiet-start', 'quiet-end', 'card-start', 'card-end', 'native-start', 'native-end', 'sized', 'sized-native']

/** Per panel: the chevron's place among the toggle's children and the labels', its drawn box, and the labels' box. */
type Chev = { chevIndex: number; labelsIndex: number; chevLeft: number; chevRight: number; labelsLeft: number; labelsRight: number; width: number; height: number }

describe("Disclosure's chevron place and size, mounted in a browser", () => {
  let read: Record<string, Chev>
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-disclosure__chev'), async (page) =>
      (await page.evaluate(`Object.fromEntries(${JSON.stringify(IDS)}.map((id) => {
        const toggle = document.getElementById(id).querySelector('.aether-disclosure__toggle')
        const kids = [...toggle.children], chev = toggle.querySelector('.aether-disclosure__chev'), labels = toggle.querySelector('.aether-disclosure__labels')
        const c = chev.getBoundingClientRect(), l = labels.getBoundingClientRect()
        return [id, { chevIndex: kids.indexOf(chev), labelsIndex: kids.indexOf(labels), chevLeft: c.left, chevRight: c.right, labelsLeft: l.left, labelsRight: l.right, width: c.width, height: c.height }]
      }))`)) as Record<string, Chev>,
    )
  }, 90_000)

  it("puts the chevron after the labels with chevron 'end', in the DOM and as drawn, on the button and the native rendering", () => {
    for (const id of ['quiet-end', 'card-end', 'native-end']) {
      const c = read[id]!
      expect(c.chevIndex, id).toBeGreaterThan(c.labelsIndex)
      expect(c.chevLeft, id).toBeGreaterThanOrEqual(c.labelsRight)
    }
  })

  it('keeps the chevron before the labels by default, in the DOM and as drawn', () => {
    for (const id of ['quiet-start', 'card-start', 'native-start']) {
      const c = read[id]!
      expect(c.chevIndex, id).toBe(0)
      expect(c.chevIndex, id).toBeLessThan(c.labelsIndex)
      expect(c.chevRight, id).toBeLessThanOrEqual(c.labelsLeft)
    }
  })

  it('draws the chevron 5 px wide and 8 px tall at the default size, wherever it stands', () => {
    for (const id of ['quiet-start', 'quiet-end', 'card-start', 'card-end', 'native-start', 'native-end']) {
      expect([read[id]!.width, read[id]!.height], id).toEqual([5, 8])
    }
  })

  it('scales the chevron with --aether-disclosure-chevron-size set on a holder, its width five eighths of its height', () => {
    for (const id of ['sized', 'sized-native']) expect([read[id]!.width, read[id]!.height], id).toEqual([10, 16])
  })
})
