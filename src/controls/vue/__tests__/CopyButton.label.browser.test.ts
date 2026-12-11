// @vitest-environment node
// A CopyButton given labelShown, mounted live in a browser: the icon and its words drawn, named by them with no tooltip
// repeating them, wider than the icon-only square beside it, and after Enter the words saying how the copy went, read by
// the status region too. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import CopyButton from '${partPath('CopyButton.vue')}'
window.copied = []
// the test page is no secure context, so it has no clipboard: one that records what it is given stands in
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied.push(t) } } })
createApp({
  render: () => h('div', { style: 'padding: 40px 20px; display: flex; gap: 8px; align-items: center' }, [
    h('button', { id: 'before' }, 'before'),
    h(CopyButton, { 'data-c': 'shown', words: 'src/model.json', label: 'Copy path', labelShown: true }),
    h(CopyButton, { 'data-c': 'icon', words: 'x', label: 'Copy the id' }),
  ]),
}).mount('#app')
`
type Read = { text: string; ax: Ax; widths: { shown: number; icon: number }; tips: number; describedby: string | null; after: { text: string; status: string; copied: string[] } }

describe('a CopyButton with its label shown, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-copy--labelled'), async (page) => {
      const q = (c: string) => `document.querySelector('[data-c="${c}"]')`
      const text = (await page.evaluate(`${q('shown')}.textContent.trim()`)) as string
      const ax = await page.ax('[data-c="shown"]')
      const widths = (await page.evaluate(`({ shown: ${q('shown')}.getBoundingClientRect().width, icon: ${q('icon')}.getBoundingClientRect().width })`)) as Read['widths']
      const tips = (await page.evaluate(`document.querySelectorAll('[role="tooltip"]').length`)) as number
      const describedby = (await page.evaluate(`${q('shown')}.getAttribute('aria-describedby')`)) as string | null
      await page.evaluate(`document.getElementById('before').focus()`)
      await page.key('Tab')
      await page.key('Enter')
      await page.evaluate(`new Promise((r) => setTimeout(r, 50))`)
      const after = (await page.evaluate(`({ text: ${q('shown')}.textContent.trim(), status: [...document.querySelectorAll('[role="status"]')].map((s) => s.textContent).join('|'), copied: window.copied })`)) as Read['after']
      return { text, ax, widths, tips, describedby, after }
    })
  }, 90_000)

  it('draws its words beside the icon and is named by them, with no tooltip repeating them', () => {
    expect(read.text).toBe('Copy path')
    expect([read.ax?.role?.value, read.ax?.name?.value]).toEqual(['button', 'Copy path'])
    expect(read.tips).toBe(1)
    expect(read.describedby).toBeNull()
  })

  it('stands wider than the icon-only square', () => {
    expect(read.widths.shown).toBeGreaterThan(read.widths.icon + 30)
  })

  it('copies on Enter, its words and the status region saying so', () => {
    expect(read.after.copied).toEqual(['src/model.json'])
    expect(read.after.text).toBe('Copied')
    expect(read.after.status).toBe('Copied|')
  })
})
