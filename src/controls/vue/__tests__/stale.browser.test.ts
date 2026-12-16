// @vitest-environment node
// The stale look in a browser, on a light ground and on a dark one: content with `aether-stale` is dimmed by
// --aether-stale-opacity, a host's own value wins, content without the class is at full strength, and stale content
// still takes the pointer. Content that keeps `aether-stale-fade` fades as the stale class goes on and as it comes off;
// content without it changes at once both ways. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, withPage } from './browserPage'

const ENTRY = `
const app = document.getElementById('app')
app.innerHTML = [
  '<div style="background: var(--aether-surface); color: var(--aether-ink); padding: 20px">',
  '  <p class="light aether-stale">a result kept while its model is edited</p>',
  '  <p class="current">a current result</p>',
  '  <p class="own aether-stale" style="--aether-stale-opacity: 0.3">a host value</p>',
  '  <p class="fade aether-stale-fade">a result that fades</p>',
  '  <p class="snap">a result that does not</p>',
  '</div>',
  '<div style="--aether-surface: #111417; --aether-ink: #e8e6df; background: var(--aether-surface); color: var(--aether-ink); padding: 20px">',
  '  <p class="dark aether-stale">a result kept on a dark ground</p>',
  '</div>',
].join('')
`
type Read = Record<string, { opacity: string; hit: boolean }>
/** The opacity of each of the fade's two cases at the first style the browser computes after the stale class goes on,
 *  and after it comes off once that change has settled: a transition starts at the value it leaves, a change without
 *  one is at its new value at once. */
type Turn = Record<'fade' | 'snap', { on: string; off: string }>
const TURN = `(async () => {
  const out = {}
  for (const c of ['fade', 'snap']) {
    const e = document.querySelector('.' + c)
    e.classList.add('aether-stale')
    const on = getComputedStyle(e).opacity
    await new Promise((r) => setTimeout(r, 400))
    e.classList.remove('aether-stale')
    out[c] = { on, off: getComputedStyle(e).opacity }
  }
  return out })()`

describe('the stale look, in a browser', () => {
  let read: Read
  let turn: Turn
  beforeAll(async () => {
    ;[read, turn] = await withPage(await bundle(ENTRY, 'aether-stale'), async (page) => {
      // the class's own fade is waited out before the reads
      await new Promise((r) => setTimeout(r, 400))
      return [
        (await page.evaluate(`Object.fromEntries(['light', 'current', 'own', 'dark'].map((c) => {
        const e = document.querySelector('.' + c), r = e.getBoundingClientRect()
        return [c, { opacity: getComputedStyle(e).opacity, hit: document.elementFromPoint(r.left + 4, r.top + r.height / 2) === e }] }))`)) as Read,
        (await page.evaluate(TURN)) as Turn,
      ] as const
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

  it('fades content that keeps aether-stale-fade as the stale class goes on and as it comes off', () => {
    expect(turn.fade).toEqual({ on: '1', off: read.light!.opacity })
  })

  it('changes content without aether-stale-fade at once, both ways', () => {
    expect(turn.snap).toEqual({ on: read.light!.opacity, off: '1' })
  })
})
