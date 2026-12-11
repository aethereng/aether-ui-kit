// @vitest-environment node
// Player's options for a spoken text, mounted live in a browser: `labels` names its controls in the caller's words, a bound
// `captions` draws a captions toggle, `speedMode: 'none'` draws no speed button, `marks` makes the seek line's arrows go from
// one part to the next, and `valueText` is the seek line's value as read out. See browserPage.ts for why this runs in Chrome.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/* The gallery's two themes, read from its own stylesheet as StepControl's test reads them: the pressed toggle is measured on
   the bar in the kit's palette and in each. */
const GALLERY = readFileSync(fileURLToPath(new URL('../../../gallery/styles/theme.css', import.meta.url)), 'utf8')
const themeOf = (block: RegExp): Record<string, string> =>
  Object.fromEntries([...(block.exec(GALLERY)?.[1] ?? '').matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
const THEMES = {
  paper: themeOf(/html\[data-theme='paper'\],\n:root\s*\{([\s\S]*?)\n\}/),
  timber: themeOf(/html\[data-theme='timber'\]\s*\{([\s\S]*?)\n\}/),
}

/** In the page: the pressed captions toggle painted as the page paints it, layer on layer over the probe's ground (the
 *  ground, the bar's fill, the toggle's fill), with the contrast of its ink on its fill and of its border on the bar. */
const PAINT = `window.__cc = () => { const c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true })
  const paint = (...fills) => { x.clearRect(0, 0, 1, 1); for (const f of fills) { x.fillStyle = f; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const lum = (p) => { const l = p.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const ratio = (a, b) => { const p = lum(a), q = lum(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05) }
  const ground = getComputedStyle(document.getElementById('ground')).backgroundColor
  const bar = getComputedStyle(document.querySelector('#course .aether-player')).backgroundColor
  const b = getComputedStyle(document.querySelector('#course .at-cc') ?? document.body)
  const under = paint(ground, bar), fill = paint(ground, bar, b.backgroundColor)
  return { ink: ratio(paint(ground, bar, b.backgroundColor, b.color), fill), border: ratio(paint(ground, bar, b.borderTopColor), under), fill: fill.join(','), under: under.join(',') } }
true`

/** A spoken text of four parts over 20 s, in the caller's words, with a captions toggle and no speed or stop button; and a
 *  player given none of the new options. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Player from '${partPath('Player.vue')}'
const at = ref(0)
const cc = ref(false)
window.__set = (t) => { at.value = t; return true }
window.__at = () => at.value
const labels = { play: 'Start', pause: 'Hold', replay: 'Again', seek: 'Lesson time', captions: 'Subtitles' }
createApp({
  render: () => h('div', { id: 'ground', style: 'padding: 20px; width: 600px; display: flex; flex-direction: column; gap: 20px; background: var(--aether-surface)' }, [
    h('button', { id: 'before' }, 'before'),
    h('div', { id: 'course' }, h(Player, { current: at.value, duration: 20, playing: false, labels, captions: cc.value, 'onUpdate:captions': (v) => (cc.value = v),
      speedMode: 'none', stoppable: false, marks: [9, 0, 4, 15], valueText: (t, d) => t + ' of ' + d, onSeek: (t) => (at.value = t) })),
    h('button', { id: 'after' }, 'after'),
    h('div', { id: 'plain' }, h(Player, { current: 2, duration: 20, playing: false })),
  ]),
}).mount('#app')
`
type Step = { step: string; focused: string; at: number; cc: string }
type Painted = { ink: number; border: number; fill: string; under: string }
type Read = {
  steps: Step[]
  ax: Record<'play' | 'seek' | 'ccOff' | 'ccOn', Ax>
  valuetext: string
  course: string[]
  plain: { buttons: string[]; valuetext: string | null; cc: number }
  painted: Record<string, Painted>
  look: { on: [string, string, string]; off: [string, string]; cool: string; wash: string }
}

describe('Player for a spoken text, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'at-scrub'), async (page) => {
      const steps: Step[] = []
      const state = async (step: string) =>
        steps.push({ step, ...((await page.evaluate(`(() => { const a = document.activeElement
          return { focused: a?.id || a?.getAttribute('aria-label') || '', at: window.__at(),
            cc: document.querySelector('#course .at-cc')?.getAttribute('aria-pressed') ?? 'none' } })()`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      await state('start')
      for (const k of ['Tab', 'Tab', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'ArrowDown', 'End']) {
        await page.key(k)
        await state(k)
      }
      // 1.5 into the part at 9, past the grace of 1: back goes to that part's start; 0.5 into it, to the part before
      await page.evaluate(`window.__set(10.5)`)
      await page.key('ArrowLeft')
      await state('ArrowLeft at 10.5')
      await page.evaluate(`window.__set(9.5)`)
      await page.key('ArrowLeft')
      await state('ArrowLeft at 9.5')
      const seek = await page.ax('#course .at-scrub')
      /* The value text is read from the attribute: Chrome's DevTools tree gives a native range's `valuetext` as its number
         whatever aria-valuetext says, as it does for the kit's Slider, which sets the attribute the same way. */
      const valuetext = (await page.evaluate(`document.querySelector('#course .at-scrub').getAttribute('aria-valuetext')`)) as string
      for (const k of ['Tab', 'Enter']) {
        await page.key(k)
        await state(k)
      }
      const ccOn = await page.ax('#course .at-cc')
      await page.key(' ')
      await state('Space')
      const ccOff = await page.ax('#course .at-cc')
      await page.key('Tab')
      await state('Tab')
      const play = await page.ax('#course .at-play')
      const course = (await page.evaluate(`[...document.querySelectorAll('#course button, #course input')].map((b) => b.getAttribute('aria-label'))`)) as string[]
      const plain = (await page.evaluate(`({ buttons: [...document.querySelectorAll('#plain button, #plain input')].map((b) => b.getAttribute('aria-label')),
        valuetext: document.querySelector('#plain .at-scrub').getAttribute('aria-valuetext'), cc: document.querySelectorAll('#plain .at-cc').length })`)) as Read['plain']
      // the toggle on, as the course's reader sees it, against the off look
      await page.evaluate(`document.querySelector('#course .at-cc')?.click()`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`)
      const look = (await page.evaluate(`(() => { const s = getComputedStyle(document.querySelector('#course .at-cc') ?? document.body), o = getComputedStyle(document.querySelector('#plain .at-speed'))
        const tone = (v) => { const p = document.createElement('i'); p.style.color = 'var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c }
        return { on: [s.backgroundColor, s.color, s.borderTopColor], off: [o.backgroundColor, o.borderTopColor], cool: tone('--aether-cool'), wash: tone('--aether-cool-wash') } })()`)) as Read['look']
      await page.evaluate(PAINT)
      const painted: Read['painted'] = { kit: (await page.evaluate(`window.__cc()`)) as Painted }
      for (const [name, tokens] of Object.entries(THEMES)) {
        await page.evaluate(`(() => { const r = document.documentElement.style; for (const [k, v] of ${JSON.stringify(Object.entries(tokens))}) r.setProperty(k, v); return true })()`)
        painted[name] = (await page.evaluate(`window.__cc()`)) as Painted
      }
      return { steps, ax: { play, seek, ccOn, ccOff }, valuetext, course, plain, painted, look }
    })
  }, 90_000)

  it('steps the seek line from part to part on the arrows, back to a part\'s start past the grace, and to the ends on Home and End', () => {
    expect(read.steps).toEqual([
      { step: 'start', focused: 'before', at: 0, cc: 'false' },
      { step: 'Tab', focused: 'Start', at: 0, cc: 'false' },
      { step: 'Tab', focused: 'Lesson time', at: 0, cc: 'false' },
      { step: 'ArrowRight', focused: 'Lesson time', at: 4, cc: 'false' },
      { step: 'ArrowRight', focused: 'Lesson time', at: 9, cc: 'false' },
      { step: 'ArrowLeft', focused: 'Lesson time', at: 4, cc: 'false' },
      { step: 'ArrowUp', focused: 'Lesson time', at: 9, cc: 'false' },
      { step: 'ArrowRight', focused: 'Lesson time', at: 15, cc: 'false' },
      { step: 'ArrowRight', focused: 'Lesson time', at: 20, cc: 'false' },
      { step: 'ArrowLeft', focused: 'Lesson time', at: 15, cc: 'false' },
      { step: 'Home', focused: 'Lesson time', at: 0, cc: 'false' },
      { step: 'ArrowDown', focused: 'Lesson time', at: 0, cc: 'false' },
      { step: 'End', focused: 'Lesson time', at: 20, cc: 'false' },
      { step: 'ArrowLeft at 10.5', focused: 'Lesson time', at: 9, cc: 'false' },
      { step: 'ArrowLeft at 9.5', focused: 'Lesson time', at: 4, cc: 'false' },
      { step: 'Tab', focused: 'Subtitles', at: 4, cc: 'false' },
      { step: 'Enter', focused: 'Subtitles', at: 4, cc: 'true' },
      { step: 'Space', focused: 'Subtitles', at: 4, cc: 'false' },
      { step: 'Tab', focused: 'after', at: 4, cc: 'false' },
    ])
  })

  it('names its controls in the caller\'s words and reads the seek line\'s value through valueText', () => {
    expect([read.ax.play?.role?.value, read.ax.play?.name?.value]).toEqual(['button', 'Start'])
    expect([read.ax.seek?.role?.value, read.ax.seek?.name?.value, read.valuetext]).toEqual(['slider', 'Lesson time', '4 of 20'])
    expect([read.ax.ccOn?.role?.value, read.ax.ccOn?.name?.value, axProp(read.ax.ccOn, 'pressed')]).toEqual(['button', 'Subtitles', 'true'])
    expect(axProp(read.ax.ccOff, 'pressed')).toBe('false')
  })

  it('draws no speed button with speedMode none and no stop when not stoppable: the play button, the seek line and the toggle', () => {
    expect(read.course).toEqual(['Start', 'Lesson time', 'Subtitles'])
  })

  it('leaves a player given none of these as it was: no toggle, the speed button, the kit\'s English and no value text', () => {
    expect(read.plain).toEqual({ buttons: ['Play', 'Scrub', 'Playback speed', 'Stop'], valuetext: null, cc: 0 })
  })

  it('draws the toggle on in the cool ink on its wash, as a chosen speed preset is drawn', () => {
    expect(read.look.on).toEqual([read.look.wash, read.look.cool, read.look.cool])
    expect(read.look.off[1]).not.toBe(read.look.cool)
  })

  it('keeps the pressed toggle\'s ink at 4.5:1 on its fill and its border at 3:1 on the bar, in every palette', () => {
    expect(Object.keys(THEMES.timber).length).toBeGreaterThan(10)
    expect(read.painted.timber!.fill).not.toBe(read.painted.kit!.fill)
    for (const [name, p] of Object.entries(read.painted)) {
      expect(p.ink, `${name}: ink on ${p.fill}`).toBeGreaterThanOrEqual(4.5)
      expect(p.border, `${name}: border on ${p.under}`).toBeGreaterThanOrEqual(3)
    }
  })
})
