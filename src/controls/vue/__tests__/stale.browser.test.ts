// @vitest-environment node
// The stale look in a browser, on a light ground and on a dark one: content with `aether-stale` is dimmed by
// --aether-stale-opacity, a host's own value wins, content without the class is at full strength, and stale content
// still takes the pointer. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, withPage } from './browserPage'

const ENTRY = `
const app = document.getElementById('app')
app.innerHTML = [
  '<div style="background: var(--aether-surface); color: var(--aether-ink); padding: 20px">',
  '  <p class="light aether-stale">a result kept while its model is edited</p>',
  '  <p class="current">a current result</p>',
  '  <p class="own aether-stale" style="--aether-stale-opacity: 0.3">a host value</p>',
  '</div>',
  '<div style="--aether-surface: #111417; --aether-ink: #e8e6df; background: var(--aether-surface); color: var(--aether-ink); padding: 20px">',
  '  <p class="dark aether-stale">a result kept on a dark ground</p>',
  '</div>',
].join('')
`
type Read = Record<string, { opacity: string; hit: boolean }>

describe('the stale look, in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-stale'), async (page) => {
      // the class's own fade is waited out before the reads
      await new Promise((r) => setTimeout(r, 400))
      return (await page.evaluate(`Object.fromEntries(['light', 'current', 'own', 'dark'].map((c) => {
        const e = document.querySelector('.' + c), r = e.getBoundingClientRect()
        return [c, { opacity: getComputedStyle(e).opacity, hit: document.elementFromPoint(r.left + 4, r.top + r.height / 2) === e }] }))`)) as Read
    })
  }, 90_000)

  it('dims stale content by the token on a light ground and on a dark one, alike', () => {
    expect(read.light!.opacity).toBe(read.dark!.opacity)
    expect(Number(read.light!.opacity)).toBeLessThan(1)
    expect(Number(read.light!.opacity)).toBeGreaterThan(0)
  })

  it('leaves current content at full strength, and takes a host’s own value', () => {
    expect(read.current!.opacity).toBe('1')
    expect(read.own!.opacity).toBe('0.3')
  })

  it('keeps stale content under the pointer', () => {
    expect([read.light!.hit, read.dark!.hit]).toEqual([true, true])
  })
})
