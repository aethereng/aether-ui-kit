// @vitest-environment node
// A Switch mounted live in a browser, the default slim editable, slim read-only, and the pill: the track it draws, the room a
// layout gives it, and the target a press lands on. A slim switch's target covers the whole room, edge to edge and no
// further, at least 24 px each way, and a press at its corner toggles it. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Switch from '${partPath('Switch.vue')}'
const on = ref(false)
window.__on = () => on.value
createApp({
  render: () => h('div', { style: 'padding: 60px; display: flex; flex-direction: column; gap: 30px; align-items: flex-start' }, [
    h('div', { style: 'display: flex; align-items: center' }, [h(Switch, { class: 'rw', 'aria-label': 'rw', modelValue: on.value, 'onUpdate:modelValue': (v) => (on.value = v) })]),
    h('div', { style: 'display: flex; align-items: center' }, [h(Switch, { class: 'ro', variant: 'slim', 'aria-label': 'ro', modelValue: true, readonly: true })]),
    h('div', { style: 'display: flex; align-items: center' }, [h(Switch, { class: 'pill', variant: 'pill', 'aria-label': 'pill', modelValue: false })]),
  ]),
}).mount('#app')
`
type Box = { left: number; top: number; width: number; height: number }
type Look = { track: Box; room: Box; knob: number; travel: string; hits: Record<string, boolean>; target: [number, number] }

/** The track's box, the room its parent row gives it, the knob's side, the knob's travel, which points of the
 *  room's corners and of the pixels just past them land on the switch, and the width and height of the target a press
 *  lands on: the count of whole-pixel points across the track's middle, from 10 px outside the room, that land on
 *  the switch. */
const LOOK = (cls: string) => `(() => { const s = document.querySelector('.${cls}'), r = s.getBoundingClientRect(), p = s.parentElement.getBoundingClientRect()
  const after = getComputedStyle(s, '::after'), box = (b) => ({ left: b.left, top: b.top, width: b.width, height: b.height })
  const at = (x, y) => document.elementFromPoint(x, y) === s
  const span = (from, to, point) => { let n = 0; for (let v = Math.floor(from); v <= to; v++) if (at(...point(v))) n++; return n }
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2
  return { track: box(r), room: box(p), knob: parseFloat(after.width), travel: getComputedStyle(s, '::after').transform,
    hits: { 'top left in': at(p.left + 0.5, p.top + 0.5), 'bottom right in': at(p.right - 0.5, p.bottom - 0.5),
      'left out': at(p.left - 1, r.top + r.height / 2), 'right out': at(p.right + 1, r.top + r.height / 2),
      'above out': at(r.left + r.width / 2, p.top - 1), 'below out': at(r.left + r.width / 2, p.bottom + 1) },
    target: [span(p.left - 10, p.right + 10, (x) => [x, cy]), span(p.top - 10, p.bottom + 10, (y) => [cx, y])] } })()`

describe('a Switch in a browser: the track it draws and the target a press lands on', () => {
  let looks: Record<string, Look>
  let pressed: boolean[]
  beforeAll(async () => {
    ;[looks, pressed] = await withPage(await bundle(ENTRY, 'aether-switch'), async (page) => {
      const out: Record<string, Look> = {}
      for (const cls of ['rw', 'ro', 'pill']) out[cls] = (await page.evaluate(LOOK(cls))) as Look
      const room = out.rw!.room
      const values: boolean[] = [(await page.evaluate('window.__on()')) as boolean]
      await page.click(room.left + 1, room.top + 1)
      values.push((await page.evaluate('window.__on()')) as boolean)
      await page.click(room.left + room.width - 1, room.top + room.height - 1)
      values.push((await page.evaluate('window.__on()')) as boolean)
      await page.click(room.left - 2, room.top + room.height / 2)
      values.push((await page.evaluate('window.__on()')) as boolean)
      return [out, values] as const
    })
  }, 90_000)

  it('draws the pill as the whole room, its track the box a layout gives it', () => {
    const { track, room } = looks.pill!
    expect([track.width, track.height]).toEqual([room.width, room.height])
    expect([room.width, room.height]).toEqual([38, 22])
  })

  it('draws a slim track smaller than the room a layout gives it, centred in that room', () => {
    for (const cls of ['rw', 'ro']) {
      const { track, room } = looks[cls]!
      expect([room.width, room.height], cls).toEqual([38, 24])
      expect(track.width, cls).toBeLessThan(room.width)
      expect(track.height, cls).toBeLessThan(room.height)
      expect(track.left - room.left, cls).toBe(room.left + room.width - track.left - track.width)
      expect(track.top - room.top, cls).toBe(room.top + room.height - track.top - track.height)
    }
  })

  it('takes a press anywhere in that room and nowhere past it, editable and read-only alike', () => {
    for (const cls of ['rw', 'ro']) {
      expect(looks[cls]!.hits, cls).toEqual({
        'top left in': true,
        'bottom right in': true,
        'left out': false,
        'right out': false,
        'above out': false,
        'below out': false,
      })
    }
  })

  it('gives a slim switch a target of at least 24 px each way, the room the pill takes in width and 24 px tall', () => {
    for (const cls of ['rw', 'ro']) expect(looks[cls]!.target, cls).toEqual([38, 24])
    expect(looks.pill!.target).toEqual([38, 22])
  })

  it('toggles on a click at a corner of the room, and not on one just past it', () => {
    expect(pressed).toEqual([false, true, false, false])
  })

  it('keeps the knob inside the track, its travel the track less the knob and both insets', () => {
    const { track, knob } = looks.rw!
    expect(knob).toBeLessThan(track.height)
    expect(looks.rw!.travel).toMatch(/^none$|matrix/)
    expect(track.width - knob - 2 * ((track.height - knob) / 2)).toBe(16)
  })
})
