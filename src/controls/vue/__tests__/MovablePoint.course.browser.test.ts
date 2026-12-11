// @vitest-environment node
// MovablePoint, mounted live in a browser inside the page's own drawings: its role and names, the arrow keys through the
// caller's constraint (in a drawing whose y runs up as well), Shift's step, a drag that keeps its grab offset and reads the
// screen matrix once, a disabled point, and the dot and its focus ring against the surface in every palette. See
// browserPage.ts for why this runs in Chrome.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/* The gallery's two themes, read from its own stylesheet as Player's test reads them: the dot and the ring are measured on
   the surface in the kit's palette and in each. */
const GALLERY = readFileSync(fileURLToPath(new URL('../../../gallery/styles/theme.css', import.meta.url)), 'utf8')
const themeOf = (block: RegExp): Record<string, string> =>
  Object.fromEntries([...(block.exec(GALLERY)?.[1] ?? '').matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
const THEMES = {
  paper: themeOf(/html\[data-theme='paper'\],\n:root\s*\{([\s\S]*?)\n\}/),
  timber: themeOf(/html\[data-theme='timber'\]\s*\{([\s\S]*?)\n\}/),
}

/** In the page: the first point's dot fill and focus ring stroke, each painted over the surface the dot is stroked in, on a
 *  1x1 canvas as the page paints it, with the contrast of each on the surface. */
const PAINT = `window.__paint = () => { const c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true })
  const paint = (...fills) => { x.clearRect(0, 0, 1, 1); for (const f of fills) { x.fillStyle = f; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const lum = (p) => { const l = p.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const ratio = (a, b) => { const p = lum(a), q = lum(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05) }
  const dot = getComputedStyle(document.querySelector('#a .aether-movable-point__dot') ?? document.body)
  const ring = getComputedStyle(document.querySelector('#a .aether-movable-point__ring') ?? document.body)
  const surface = paint(dot.stroke), fill = paint(dot.stroke, dot.fill), stroke = paint(dot.stroke, ring.stroke)
  return { dot: ratio(fill, surface), ring: ratio(stroke, surface), surface: surface.join(','), fill: fill.join(','), stroke: stroke.join(',') } }
true`

/** Four of the page's drawings: A clamped to a box, stepping 5 and 1 on Shift; B in a group whose y runs up; D on one axis,
 *  at 2 px a user unit, for the drag; C disabled. And a lone point mounted on its own app, to unmount in the middle of a drag. */
const ENTRY = `
import { createApp, h, reactive } from 'vue'
import MovablePoint from '${partPath('MovablePoint.vue')}'
const moves = (window.__moves = [])
const a = reactive({ x: 90, y: 50 }), b = reactive({ x: 50, y: 50 }), d = reactive({ x: 100, y: 50 })
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
window.__state = () => ({ a: [a.x, a.y], b: [b.x, b.y], d: [d.x, d.y] })
const svg = (id, w, h_, box, kids) => h('svg', { id, width: w, height: h_, viewBox: box, style: 'background: var(--aether-surface)' }, kids)
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 860px; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    svg('plain', 400, 200, '0 0 200 100', h(MovablePoint, { id: 'a', x: a.x, y: a.y, label: 'A at ' + a.x + ', ' + a.y, step: 5, shiftStep: 1,
      constrain: (x, y) => ({ x: clamp(x, 80, 100), y: clamp(y, 40, 60) }), onMove: (x, y) => { moves.push(['a', x, y]); a.x = x; a.y = y } })),
    svg('flip', 200, 200, '0 0 100 100', h('g', { transform: 'translate(0 100) scale(1 -1)' },
      h(MovablePoint, { id: 'b', x: b.x, y: b.y, label: 'B at ' + b.x + ', ' + b.y, roledescription: 'load point', step: 10,
        onMove: (x, y) => { moves.push(['b', x, y]); b.x = x; b.y = y } }))),
    svg('off', 200, 100, '0 0 100 50', h(MovablePoint, { id: 'c', x: 50, y: 25, label: 'C at 50, 25', disabled: true, onMove: (x, y) => moves.push(['c', x, y]) })),
    h('button', { id: 'after' }, 'after'),
    svg('axis', 400, 200, '0 0 200 100', h(MovablePoint, { id: 'd', x: d.x, y: d.y, label: 'D at ' + d.x, constrain: (x) => ({ x: clamp(x, 10, 190), y: 50 }),
      onMove: (x, y) => { moves.push(['d', x, y]); d.x = x; d.y = y } })),
    h('div', { id: 'lone' }),
  ]),
}).mount('#app')

/* A point on an app of its own, so the test can unmount it. */
const mount = (Part, props, el) => {
  const app = createApp({ render: () => h('svg', { width: 100, height: 100, viewBox: '0 0 100 100' }, h(Part, props)) })
  app.mount(el)
  return app
}
window.__lone = () => {
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener
  const global = (t) => t === window || t === document || t === document.body || t === document.documentElement
  let held = 0
  EventTarget.prototype.addEventListener = function (...args) { if (global(this)) held++; return add.apply(this, args) }
  EventTarget.prototype.removeEventListener = function (...args) { if (global(this)) held--; return remove.apply(this, args) }
  const app = mount(MovablePoint, { id: 'lone-point', x: 50, y: 50, label: 'Lone', onMove: (x, y) => moves.push(['lone', x, y]) }, '#lone')
  const g = document.getElementById('lone-point'), r = g?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 }
  const at = (dx) => ({ bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height / 2 })
  g?.dispatchEvent(new PointerEvent('pointerdown', at(0)))
  g?.dispatchEvent(new PointerEvent('pointermove', at(5)))
  app.unmount()
  document.dispatchEvent(new PointerEvent('pointermove', at(10)))
  window.dispatchEvent(new PointerEvent('pointermove', at(15)))
  EventTarget.prototype.addEventListener = add
  EventTarget.prototype.removeEventListener = remove
  return { held, gone: !document.getElementById('lone-point'), moves: moves.filter((m) => m[0] === 'lone') }
}
`

type Step = { step: string; focused: string; a: [number, number]; b: [number, number]; bScreenY: number; moves: number }
type Painted = { dot: number; ring: number; surface: string; fill: string; stroke: string }
type Drag = { moves: [string, number, number][]; ctm: number; focused: string; start: [number, number] }
type Read = {
  steps: Step[]
  ax: Record<'a' | 'b' | 'c', Ax>
  roledescription: Record<'a' | 'b', string | null>
  off: { tabindex: string | null; disabled: string | null; opacity: string; moves: number }
  drag: Drag
  lone: { held: number; gone: boolean; moves: unknown[] }
  painted: Record<string, Painted>
}

/** In the page: a drag on point D through PointerEvents on its dot (a press 3 px right and 5 px down of the dot's centre, 20
 *  moves of 4 px across and 6 px down, a frame apart, and a release), counting the screen matrix reads it makes. */
const DRAG = `(async () => {
  const g = document.getElementById('d'), dot = g?.querySelector('.aether-movable-point__dot')
  const r = dot?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 }
  const cx = r.left + r.width / 2 + 3, cy = r.top + r.height / 2 + 5
  const ev = (type, i) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: cx + 4 * i, clientY: cy + 6 * i })
  const read = SVGGraphicsElement.prototype.getScreenCTM
  let ctm = 0
  SVGGraphicsElement.prototype.getScreenCTM = function () { ctm++; return read.call(this) }
  const start = window.__state().d
  const before = window.__moves.length
  ;(dot ?? document.body).dispatchEvent(ev('pointerdown', 0))
  for (let i = 1; i <= 20; i++) {
    ;(dot ?? document.body).dispatchEvent(ev('pointermove', i))
    await new Promise((res) => requestAnimationFrame(res))
  }
  ;(dot ?? document.body).dispatchEvent(ev('pointerup', 20))
  SVGGraphicsElement.prototype.getScreenCTM = read
  return { moves: window.__moves.slice(before), ctm, focused: document.activeElement?.id ?? '', start }
})()`

describe('MovablePoint in the page\'s own drawings, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-movable-point'), async (page) => {
      const steps: Step[] = []
      const state = async (step: string) =>
        steps.push({ step, ...((await page.evaluate(`(() => { const s = window.__state?.() ?? { a: [], b: [] }
          const r = document.querySelector('#b .aether-movable-point__dot')?.getBoundingClientRect()
          return { focused: document.activeElement?.id ?? '', a: s.a, b: s.b, bScreenY: r ? r.top + r.height / 2 : -1, moves: window.__moves?.length ?? -1 } })()`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before')?.focus()`)
      await state('start')
      const keys: [string, number?][] = [['Tab'], ['ArrowRight'], ['ArrowRight'], ['ArrowRight'], ['ArrowLeft'], ['ArrowUp'], ['ArrowUp'], ['ArrowUp'], ['ArrowDown'],
        ['ArrowRight', 8], ['ArrowDown', 8], ['Enter'], ['Tab'], ['ArrowUp'], ['ArrowRight'], ['Tab']]
      for (const [k, mod] of keys) {
        await page.key(k, mod)
        await state(mod ? `Shift+${k}` : k)
      }
      const ax = { a: await page.ax('#a'), b: await page.ax('#b'), c: await page.ax('#c') }
      // Chrome's DevTools tree gives aria-roledescription as the node's `roledescription` property, so it is read there
      const roledescription = { a: (axProp(ax.a, 'roledescription') as string | undefined) ?? null, b: (axProp(ax.b, 'roledescription') as string | undefined) ?? null }
      // the disabled point, pressed, dragged and given an arrow key straight on its element
      const off = (await page.evaluate(`(() => { const g = document.getElementById('c'), n = window.__moves.length
        const ev = (type, i) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: 100 + 10 * i, clientY: 60 })
        for (const [t, i] of [['pointerdown', 0], ['pointermove', 1], ['pointermove', 2], ['pointerup', 2]]) g?.dispatchEvent(ev(t, i))
        g?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
        return { tabindex: g?.getAttribute('tabindex') ?? null, disabled: g?.getAttribute('aria-disabled') ?? null, opacity: g ? getComputedStyle(g).opacity : '',
          moves: window.__moves.filter((m) => m[0] === 'c').length + (window.__moves.length - n) } })()`)) as Read['off']
      const drag = (await page.evaluate(DRAG)) as Drag
      const lone = (await page.evaluate(`window.__lone?.() ?? { held: -1, gone: false, moves: [] }`)) as Read['lone']
      await page.evaluate(PAINT)
      const painted: Read['painted'] = { kit: (await page.evaluate(`window.__paint()`)) as Painted }
      for (const [name, tokens] of Object.entries(THEMES)) {
        await page.evaluate(`(() => { const r = document.documentElement.style; for (const [k, v] of ${JSON.stringify(Object.entries(tokens))}) r.setProperty(k, v); return true })()`)
        painted[name] = (await page.evaluate(`window.__paint()`)) as Painted
      }
      return { steps, ax, roledescription, off, drag, lone, painted }
    })
  }, 90_000)

  it('reads as a button named by its label, with the value in it, and the caller\'s role description', () => {
    expect([read.ax.a?.role?.value, read.ax.a?.name?.value]).toEqual(['button', 'A at 96, 46'])
    expect([read.ax.b?.role?.value, read.ax.b?.name?.value]).toEqual(['button', 'B at 60, 60'])
    expect(read.roledescription).toEqual({ a: 'movable point', b: 'load point' })
  })

  it('moves by the step on the arrows through the caller\'s constraint, stops at its edge, moves by shiftStep on Shift, and takes no other key', () => {
    const at = (s: Step) => [s.step, s.focused, s.a, s.moves]
    expect(read.steps.slice(0, 13).map(at)).toEqual([
      ['start', 'before', [90, 50], 0],
      ['Tab', 'a', [90, 50], 0],
      ['ArrowRight', 'a', [95, 50], 1],
      ['ArrowRight', 'a', [100, 50], 2],
      // the clamp's edge: the point stays, and nothing is emitted
      ['ArrowRight', 'a', [100, 50], 2],
      ['ArrowLeft', 'a', [95, 50], 3],
      ['ArrowUp', 'a', [95, 45], 4],
      ['ArrowUp', 'a', [95, 40], 5],
      ['ArrowUp', 'a', [95, 40], 5],
      ['ArrowDown', 'a', [95, 45], 6],
      ['Shift+ArrowRight', 'a', [96, 45], 7],
      ['Shift+ArrowDown', 'a', [96, 46], 8],
      ['Enter', 'a', [96, 46], 8],
    ])
  })

  it('moves up on screen on ArrowUp in a drawing whose y runs up, and right on ArrowRight', () => {
    const [tab, up, right] = read.steps.slice(13, 16)
    expect([tab!.focused, tab!.b, up!.b, right!.b]).toEqual(['b', [50, 50], [50, 60], [60, 60]])
    // 10 user units at 2 px each: 20 px higher on screen
    expect(up!.bScreenY - tab!.bScreenY).toBeCloseTo(-20, 1)
    expect(right!.bScreenY).toBeCloseTo(up!.bScreenY, 1)
  })

  it('leaves a disabled point out of the tab order, dimmed, and deaf to the pointer and the keys', () => {
    expect(read.steps.at(-1)).toMatchObject({ step: 'Tab', focused: 'after' })
    expect(read.off).toEqual({ tabindex: null, disabled: 'true', opacity: '0.55', moves: 0 })
    expect(axProp(read.ax.c, 'disabled')).toBe(true)
  })

  it('drags through the constraint, keeping the grab offset, and focuses the point', () => {
    const d = read.drag
    expect(d.start).toEqual([100, 50])
    expect(d.moves.length).toBe(20)
    // 4 px a move at 2 px a unit: 2 units, from where the point was and not from where the pointer pressed
    expect(d.moves[0]).toEqual(['d', 102, 50])
    expect(d.moves.at(-1)).toEqual(['d', 140, 50])
    expect(d.moves.map((m) => m[2])).toEqual(Array(20).fill(50))
    expect(d.focused).toBe('d')
  })

  it('reads the screen matrix once for a drag of 20 moves, never per move', () => {
    expect(read.drag.ctm, `getScreenCTM calls in the drag: ${read.drag.ctm}`).toBe(1)
  })

  it('leaves no listener behind when unmounted in the middle of a drag', () => {
    expect(read.lone.gone).toBe(true)
    expect(read.lone.held).toBe(0)
    // the one move made before the unmount, and none after
    expect(read.lone.moves).toEqual([['lone', 55, 50]])
  })

  it('keeps the dot and its focus ring at 3:1 on the surface, in every palette', () => {
    expect(Object.keys(THEMES.timber).length).toBeGreaterThan(10)
    expect(read.painted.timber!.surface).not.toBe(read.painted.kit!.surface)
    for (const [name, p] of Object.entries(read.painted)) {
      expect(p.dot, `${name}: dot ${p.fill} on ${p.surface}, ${p.dot.toFixed(2)}:1`).toBeGreaterThanOrEqual(3)
      expect(p.ring, `${name}: ring ${p.stroke} on ${p.surface}, ${p.ring.toFixed(2)}:1`).toBeGreaterThanOrEqual(3)
    }
  })
})
