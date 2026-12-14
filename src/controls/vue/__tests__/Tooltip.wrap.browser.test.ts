// @vitest-environment node
// Tooltip's words, mounted live in a browser: a word longer than the bubble's widest line breaks inside the bubble, and
// a short tip keeps its words whole on one line. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** A content digest: 64 characters with no break opportunity in them, no hyphen, slash or space. */
const LONG = 'sha256:' + '9f86d081884c7d659a2feaa0c55ad015'.repeat(2)
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
const long = ref(), short = ref()
window.show = () => { long.value.show(); short.value.show() }
createApp({
  render: () => h('div', { style: 'padding: 60px; display: flex; gap: 300px' }, [
    h(Tooltip, { ref: long, text: ${JSON.stringify(LONG)} }, () => h('button', { id: 'a' }, 'File')),
    h(Tooltip, { ref: short, text: 'Open the file' }, () => h('button', { id: 'b' }, 'Open')),
  ]),
}).mount('#app')
`
type Bubble = { scroll: number; client: number; height: number; line: number }

describe("Tooltip's words, mounted in a browser", () => {
  let bubbles: Bubble[]
  beforeAll(async () => {
    bubbles = await withPage(
      await bundle(ENTRY, 'aether-tooltip'),
      async (page) => {
        await page.evaluate('window.show()')
        await page.evaluate('new Promise((r) => setTimeout(r, 300))')
        return (await page.evaluate(`[...document.querySelectorAll('.aether-tooltip')].map((t) => { const s = getComputedStyle(t)
          return { scroll: t.scrollWidth, client: t.clientWidth, height: t.getBoundingClientRect().height, line: parseFloat(s.lineHeight) } })`)) as Bubble[]
      },
      { width: 1000, height: 400 },
    )
  }, 90_000)

  it('shows both tips', () => {
    expect(bubbles).toHaveLength(2)
  })

  it('breaks a word longer than its widest line inside the bubble', () => {
    const [long] = bubbles
    expect(long!.scroll).toBeLessThanOrEqual(long!.client)
    expect(long!.height).toBeGreaterThan(2 * long!.line)
  })

  it('keeps a short tip on one line, its words whole', () => {
    const [, short] = bubbles
    expect(short!.scroll).toBeLessThanOrEqual(short!.client)
    expect(short!.height).toBeLessThan(2 * short!.line)
  })
})
