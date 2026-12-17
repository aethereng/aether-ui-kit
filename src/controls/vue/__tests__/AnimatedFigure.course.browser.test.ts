// @vitest-environment node
// AnimatedFigure, mounted live in a browser with a picture of two blocks that slide by CSS, one of them half a second
// late: it plays; it pauses while the pointer is over it and while keyboard focus is in it, with its pause mark and
// focus ring; it plays again once both leave; and under reduced motion it holds the frame stillAt seconds in, with no
// mark even under the pointer.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A button to Tab from, then the figure. The slides are set in each block's own style attribute, so the part's
 *  pause has to win over a shorthand `animation` at the strongest place a host can write one. */
const ENTRY = `
import { createApp, h } from 'vue'
import AnimatedFigure from '${partPath('AnimatedFigure.vue')}'
const style = document.createElement('style')
style.textContent = '@keyframes kit-slide { from { transform: translateX(0) } to { transform: translateX(80px) } } body { margin: 0 }'
document.head.append(style)
createApp({
  render: () => h('div', { style: 'padding: 120px 40px; width: 400px' }, [
    h('button', { id: 'before' }, 'Before'),
    h(AnimatedFigure, { id: 'fig', caption: 'Slide the block', stillAt: 0.6 }, {
      default: () => h('svg', { viewBox: '0 0 100 20', 'aria-hidden': 'true' }, [
        h('rect', { id: 'block', width: 10, height: 10, style: 'animation: kit-slide 2s linear infinite' }),
        h('rect', { id: 'late', y: 10, width: 10, height: 10, style: 'animation: kit-slide 2s linear 0.5s infinite' }),
      ]),
    }),
  ]),
}).mount('#app')
`
type Shot = {
  /** The document timeline's time: 0 until the page draws its first frame, when no animation has started. */
  timeline: number
  times: (number | null)[]
  play: string
  playLate: string
  mark: string
  focused: string
  outline: string
}
type Pair = { first: Shot; then: Shot }
type Read = {
  playing: Pair
  hovered: Pair
  left: Pair
  focused: Pair
  blurred: Pair
  still: Pair
  stillHovered: Shot
  ax: Ax
}

const SHOT = `(() => {
  const fig = document.getElementById('fig')
  const css = (id) => getComputedStyle(document.getElementById(id)).animationPlayState
  return { timeline: Number(document.timeline.currentTime), times: fig.getAnimations({ subtree: true }).map((a) => a.currentTime), play: css('block'), playLate: css('late'),
    mark: getComputedStyle(fig.querySelector('.aether-animated-figure__mark')).opacity, focused: document.activeElement?.id ?? '',
    outline: getComputedStyle(fig.querySelector('.aether-animated-figure__picture')).outlineStyle }
})()`
const wait = (ms: number) => `new Promise((r) => setTimeout(() => r(true), ${ms}))`
/** Resolves once the page has drawn two frames, so its animations have started: a headless Chrome can draw its first
 *  frame later than a fixed wait after the load. */
const drawn = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`

describe('AnimatedFigure, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-animated-figure__mark'), async (page) => {
      const shot = async () => (await page.evaluate(SHOT)) as Shot
      /** Two reads 200 ms apart: a playing picture's times move between them, a paused one's do not. */
      const pair = async (): Promise<Pair> => {
        const first = await shot()
        await page.evaluate(wait(200))
        return { first, then: await shot() }
      }
      await page.evaluate(drawn)
      const playing = await pair()

      const [x, y] = (await page.evaluate(
        `(() => { const b = document.getElementById('fig').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 3] })()`,
      )) as [number, number]
      await page.hover(x, y)
      const hovered = await pair()
      await page.hover(5, 5)
      const left = await pair()

      await page.evaluate(`document.getElementById('before').focus()`)
      await page.key('Tab')
      const focused = await pair()
      await page.evaluate(`document.getElementById('before').focus()`)
      const blurred = await pair()

      await page.media('prefers-reduced-motion', 'reduce')
      const still = await pair()
      await page.hover(x, y)
      const stillHovered = await shot()
      return {
        playing,
        hovered,
        left,
        focused,
        blurred,
        still,
        stillHovered,
        ax: await page.ax('figure'),
      }
    })
  }, 60_000)

  const moving = (p: Pair) => p.then.times.map((t, i) => (t ?? 0) - (p.first.times[i] ?? 0))

  it('plays both blocks at first, with no mark and no ring', () => {
    expect(read.playing.first.timeline, 'precondition: the page has drawn a frame').toBeGreaterThan(0)
    expect(read.playing.first.times).toHaveLength(2)
    expect(read.playing.then.play).toBe('running')
    for (const d of moving(read.playing)) expect(d).toBeGreaterThan(100)
    expect(read.playing.then.mark).toBe('0')
    expect(read.playing.then.outline).toBe('none')
  })

  it('pauses while the pointer is over it, over the blocks’ own shorthand, and shows its mark', () => {
    expect(read.hovered.first.play).toBe('paused')
    expect(read.hovered.first.playLate).toBe('paused')
    expect(moving(read.hovered)).toEqual([0, 0])
    expect(read.hovered.then.mark).toBe('1')
  })

  it('plays again once the pointer leaves, and hides its mark', () => {
    expect(read.left.then.play).toBe('running')
    for (const d of moving(read.left)) expect(d).toBeGreaterThan(100)
    expect(read.left.then.mark).toBe('0')
  })

  it('takes keyboard focus as one tab stop, pauses while it holds it, and rings the picture and shows the mark', () => {
    expect(read.focused.first.focused).toBe('fig')
    expect(read.focused.first.play).toBe('paused')
    expect(moving(read.focused)).toEqual([0, 0])
    expect(read.focused.then.mark).toBe('1')
    expect(read.focused.then.outline).toBe('solid')
  })

  it('plays again once focus leaves', () => {
    expect(read.blurred.then.play).toBe('running')
    for (const d of moving(read.blurred)) expect(d).toBeGreaterThan(100)
  })

  it('holds the frame 0.6 s in under reduced motion, each block with its own delay counted, and shows no mark', () => {
    expect(read.still.first.play).toBe('paused')
    expect(read.still.first.times).toEqual([600, 600])
    expect(moving(read.still)).toEqual([0, 0])
    expect(read.still.then.mark).toBe('0')
    expect(read.stillHovered.mark).toBe('0')
  })

  it('is a figure named by its caption', () => {
    expect(read.ax?.role?.value).toBe('figure')
    expect(read.ax?.name?.value).toBe('Slide the block')
    expect(axProp(read.ax, 'focusable')).toBe(true)
  })
})
