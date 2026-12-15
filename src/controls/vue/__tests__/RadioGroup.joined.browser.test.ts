// @vitest-environment node
// The chosen segment of a joined RadioGroup, mounted live in a browser: drawn on --aether-radiogroup-joined-on-ground, the
// panel by default, laid on the surface the other segments stand on, so a translucent wash a host sets reads as it would
// on them, whatever the strip itself stands on. The other segments and a chosen option with a tone keep their grounds. See
// browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const VIEWS = [
  { value: 'scene', label: 'Scene' },
  { value: 'table', label: 'Table' },
]
const TONED = [
  { value: 'pass', label: 'Pass' },
  { value: 'fail', label: 'Fail', tone: 'danger' },
]
const WASH = 'rgba(91, 67, 214, 0.1)'
/** Two strips at the kit's default and two inside a holder that sets the token; the holder stands on the panel, so a wash
 *  laid on the page rather than on the surface would show. */
const ENTRY = `
import { createApp, h } from 'vue'
import RadioGroup from '${partPath('RadioGroup.vue')}'
const strip = (id, options, modelValue) => h(RadioGroup, { id, ariaLabel: id, variant: 'joined', options, modelValue })
createApp({
  render: () => h('div', { style: 'padding: 20px; display: grid; gap: 12px; justify-items: start; background: var(--aether-surface)' }, [
    strip('kit', ${JSON.stringify(VIEWS)}, 'scene'),
    strip('kit-toned', ${JSON.stringify(TONED)}, 'fail'),
    h('div', { style: '--aether-radiogroup-joined-on-ground: ${WASH}; background: var(--aether-panel); padding: 8px; display: grid; gap: 12px' }, [
      strip('host', ${JSON.stringify(VIEWS)}, 'scene'),
      strip('host-toned', ${JSON.stringify(TONED)}, 'fail'),
    ]),
  ]),
}).mount('#app')
`

type Segment = { drawn: string; color: string; weight: string }
type Read = { segments: Record<string, Segment>; expected: Record<string, string> }

/** In the page: the colour a ground draws, its layers painted in order on a canvas: the background colour, then the colour
 *  of a gradient laid over it. And a list of colours painted in order, for what a ground should draw. */
const PAINT = `window.__paint = (colours) => { const c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true }); for (const f of colours) { x.fillStyle = f; x.fillRect(0, 0, 1, 1) }
  return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(',') }
window.__drawn = (el) => { const s = getComputedStyle(el), over = s.backgroundImage.match(/(rgba?|color)\\([^)]*\\)/)
  return __paint(over ? [s.backgroundColor, over[0]] : [s.backgroundColor]) }
window.__token = (v) => { const p = document.createElement('i'); p.style.color = v; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c }
true`

describe('the chosen segment of a joined RadioGroup, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-radiogroup'), async (page) => {
      await page.evaluate(PAINT)
      const segments = (await page.evaluate(`Object.fromEntries([...document.querySelectorAll('.aether-radiogroup--joined button')].map((b) => {
        const s = getComputedStyle(b)
        return [b.closest('[role="radiogroup"]').id + ':' + (b.classList.contains('on') ? 'on' : 'off'), { drawn: __drawn(b), color: s.color, weight: s.fontWeight }] }))`)) as Read['segments']
      const expected = (await page.evaluate(`({ panel: __paint([__token('var(--aether-panel)')]), surface: __paint([__token('var(--aether-surface)')]),
        washed: __paint([__token('var(--aether-surface)'), '${WASH}']), ink: __token('var(--aether-ink)') })`)) as Read['expected']
      return { segments, expected }
    })
  }, 90_000)

  it('draws the chosen segment on the panel by default, the others on the surface, as before', () => {
    expect(read.segments['kit:on']!.drawn).toBe(read.expected.panel)
    expect(read.segments['kit:off']!.drawn).toBe(read.expected.surface)
    expect([read.segments['kit:on']!.color, read.segments['kit:on']!.weight]).toEqual([read.expected.ink, '600'])
  })

  it('draws the chosen segment on the ground a host sets, laid on the surface and not on what the strip stands on', () => {
    expect(read.segments['host:on']!.drawn).toBe(read.expected.washed)
    expect(read.segments['host:on']!.drawn).not.toBe(read.expected.panel)
    expect([read.segments['host:on']!.color, read.segments['host:on']!.weight]).toEqual([read.expected.ink, '600'])
  })

  it('leaves the other segments on the surface and a chosen option with a tone in its tone where a host sets the ground', () => {
    expect(read.segments['host:off']!.drawn).toBe(read.expected.surface)
    expect(read.segments['host-toned:on']!.drawn).toBe(read.segments['kit-toned:on']!.drawn)
    expect(read.segments['kit-toned:on']!.drawn).not.toBe(read.expected.panel)
  })
})
