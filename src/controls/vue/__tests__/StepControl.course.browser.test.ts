// @vitest-environment node
// StepControl's options for a lesson, mounted live in a browser: `layout: 'apart'` puts the dots and the count on top, the
// step under them and Back and Next at the foot's two ends, in that order for the keys too; `dots: 'bars'` draws a bar per
// step sharing the row; `seen` marks the steps seen; `nextPrimary` draws Next in the primary tone. See browserPage.ts for
// why this runs in Chrome.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/* The gallery's two themes, read from its own stylesheet, as FileDrop's test reads them: a bar is measured on its surface
   in the kit's palette and in each. */
const GALLERY = readFileSync(fileURLToPath(new URL('../../../gallery/styles/theme.css', import.meta.url)), 'utf8')
const themeOf = (block: RegExp): Record<string, string> =>
  Object.fromEntries([...(block.exec(GALLERY)?.[1] ?? '').matchAll(/(--aether-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
const THEMES = {
  paper: themeOf(/html\[data-theme='paper'\],\n:root\s*\{([\s\S]*?)\n\}/),
  timber: themeOf(/html\[data-theme='timber'\]\s*\{([\s\S]*?)\n\}/),
}

/** In the page: the probe's bars, each line painted over the probe's surface on a canvas as the page paints it, with the
 *  painted colour and its contrast with the surface. */
const PAINT = `window.__bars = () => { const c = document.createElement('canvas'); c.width = c.height = 1
  const x = c.getContext('2d', { willReadFrequently: true }), ground = getComputedStyle(document.getElementById('probe')).backgroundColor
  const px = (fill, alpha) => { x.clearRect(0, 0, 1, 1); x.globalAlpha = 1; x.fillStyle = ground; x.fillRect(0, 0, 1, 1); if (fill) { x.globalAlpha = alpha; x.fillStyle = fill; x.fillRect(0, 0, 1, 1) } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const lum = (p) => { const l = p.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const g = lum(px(null, 1))
  return [...document.querySelectorAll('#probe [role="radio"]')].map((d) => { const s = getComputedStyle(d, '::before'), p = px(s.backgroundColor, +s.opacity), l = lum(p)
    return { painted: p.join(','), ratio: (Math.max(l, g) + 0.05) / (Math.min(l, g) + 0.05), height: s.height } }) }
true`

/** Five steps apart, in bars, the page marking each step it shows as seen; and five round dots in a row, two seen. */
const ENTRY = `
import { createApp, h, ref, watch } from 'vue'
import StepControl from '${partPath('StepControl.vue')}'
const steps = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: 'Step ' + id }))
const at = ref('b')
const seen = ref(['a', 'b'])
watch(at, (id) => { if (!seen.value.includes(id)) seen.value = [...seen.value, id] })
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 500px; display: flex; flex-direction: column; align-items: flex-start; gap: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h(StepControl, { id: 'apart', steps, modelValue: at.value, 'onUpdate:modelValue': (v) => (at.value = v), seen: seen.value,
      backLabel: 'Back', nextLabel: 'Next', ariaLabel: 'Lesson steps', dots: 'bars', layout: 'apart', nextPrimary: true },
      () => h('p', { id: 'body' }, 'step ' + at.value)),
    h('button', { id: 'after' }, 'after'),
    h(StepControl, { id: 'round', steps, modelValue: 'c', seen: ['a', 'b'], backLabel: 'Back', nextLabel: 'Next', ariaLabel: 'Round' }),
    h(StepControl, { id: 'probe', style: 'background: var(--aether-surface)', steps, modelValue: 'b', seen: ['a'], dots: 'bars',
      backLabel: 'Back', nextLabel: 'Next', ariaLabel: 'Probe' }),
  ]),
}).mount('#app')
`
type Step = { step: string; focused: string; at: string; seen: string }
type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number }
type Bar = { bg: string; height: string; width: number }
type Painted = { painted: string; ratio: number; height: string }
type Read = {
  steps: Step[]
  ax: Ax[]
  boxes: Record<'root' | 'dots' | 'count' | 'body' | 'pager' | 'back' | 'next', Box>
  fresh: Bar[]
  bars: Bar[]
  primary: [boolean, boolean]
  round: { border: string; seen: boolean }[]
  painted: Record<string, Painted[]>
  tones: Record<'faint70' | 'soft' | 'cool' | 'selected', string>
}
/** Each bar's line, as its ::before draws it, and the bar's box width. */
const readBars = `[...document.querySelectorAll('#apart [role="radio"]')].map((d) => { const s = getComputedStyle(d, '::before')
  return { bg: s.backgroundColor, height: s.height, width: d.getBoundingClientRect().width } })`

describe('StepControl apart, in bars, with seen steps and a primary Next, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-step-control__count'), async (page) => {
      const steps: Step[] = []
      const state = async (step: string) =>
        steps.push({ step, ...((await page.evaluate(`(() => { const a = document.activeElement
          return { focused: a?.getAttribute('role') === 'radio' ? 'dot ' + a.dataset.rv : a?.id || a?.textContent.trim() || '',
            at: document.querySelector('#apart [role="radio"][aria-checked="true"]')?.dataset.rv ?? '',
            seen: [...document.querySelectorAll('#apart [data-seen]')].map((d) => d.dataset.rv).join('') } })()`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      await state('start')
      // at the start: a and b seen, b shown, c to e not seen yet
      const fresh = (await page.evaluate(readBars)) as Bar[]
      for (const k of ['Tab', 'ArrowRight', 'Tab', 'Tab', 'Enter', 'Enter']) {
        await page.key(k)
        await state(k)
      }
      await page.key('Tab')
      await state('Tab')
      const ax = await Promise.all([1, 2, 5].map((i) => page.ax(`#apart [role="radio"]:nth-child(${i})`)))
      const box = (sel: string) => `(() => { const b = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect() ?? { left: -1, top: -1, right: -1, bottom: -1, width: -1, height: -1 }; return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height } })()`
      const boxes = {} as Read['boxes']
      for (const [k, sel] of Object.entries({ root: '#apart', dots: '#apart [role="radiogroup"]', count: '#apart .aether-step-control__count', body: '#body', pager: '#apart .aether-step-control__pager', back: '#apart .aether-step-control__pager > :first-child', next: '#apart .aether-step-control__pager > :last-child' }))
        boxes[k as keyof Read['boxes']] = (await page.evaluate(box(sel))) as Box
      // back to step b: every bar has been seen now, and b is the one shown
      await page.evaluate(`document.querySelector('#apart [data-rv="b"]').click()`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`)
      const bars = (await page.evaluate(readBars)) as Bar[]
      const primary = (await page.evaluate(`['first', 'last'].map((p) => !!document.querySelector('#apart .aether-step-control__pager > :' + p + '-child')?.classList.contains('aether-button--primary'))`)) as [boolean, boolean]
      const round = (await page.evaluate(`[...document.querySelectorAll('#round [role="radio"]')].map((d) => ({ border: getComputedStyle(d, '::before').borderTopColor, seen: d.hasAttribute('data-seen') }))`)) as Read['round']
      const tone = async (v: string) => (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'var(${v})'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })()`)) as string
      // the probe's seen, chosen and unseen bars on its surface, in the kit's palette and then in each gallery theme
      await page.evaluate(PAINT)
      const painted: Read['painted'] = { kit: (await page.evaluate(`window.__bars()`)) as Painted[] }
      for (const [name, tokens] of Object.entries(THEMES)) {
        await page.evaluate(`(() => { const r = document.documentElement.style; for (const [k, v] of ${JSON.stringify(Object.entries(tokens))}) r.setProperty(k, v); return true })()`)
        painted[name] = (await page.evaluate(`window.__bars()`)) as Painted[]
      }
      await page.evaluate(`(() => { document.documentElement.removeAttribute('style'); return true })()`)
      const seenInk = (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'color-mix(in srgb, var(--aether-cool) 50%, var(--aether-cool-soft))'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })()`)) as string
      const faint70 = (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'color-mix(in srgb, var(--aether-faint) 70%, transparent)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })()`)) as string
      return { steps, ax, boxes, fresh, bars, primary, round, painted, tones: { faint70, soft: seenInk, cool: await tone('--aether-cool'), selected: await tone('--aether-selected') } }
    })
  }, 90_000)

  it('takes the keys in the order drawn: the dots, then Back, then Next; Next on the last step hands the focus to its dot, and Tab goes on to Back', () => {
    expect(read.steps).toEqual([
      { step: 'start', focused: 'before', at: 'b', seen: 'ab' },
      { step: 'Tab', focused: 'dot b', at: 'b', seen: 'ab' },
      { step: 'ArrowRight', focused: 'dot c', at: 'c', seen: 'abc' },
      { step: 'Tab', focused: 'Back', at: 'c', seen: 'abc' },
      { step: 'Tab', focused: 'Next', at: 'c', seen: 'abc' },
      { step: 'Enter', focused: 'Next', at: 'd', seen: 'abcd' },
      { step: 'Enter', focused: 'dot e', at: 'e', seen: 'abcde' },
      { step: 'Tab', focused: 'Back', at: 'e', seen: 'abcde' },
    ])
  })

  it('reads each bar as a radio named by its step, the step shown checked', () => {
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value, axProp(a, 'checked')])).toEqual([
      ['radio', 'Step a', 'false'],
      ['radio', 'Step b', 'false'],
      ['radio', 'Step e', 'true'],
    ])
  })

  it('draws the dots and count on top, the step under them, and Back and Next at the foot, at its two ends, across its holder', () => {
    const b = read.boxes
    expect(b.root.width).toBe(500)
    expect(b.dots.bottom).toBeLessThanOrEqual(b.body.top)
    expect(b.count.bottom).toBeLessThanOrEqual(b.body.top)
    expect(b.body.bottom).toBeLessThanOrEqual(b.pager.top)
    expect(Math.abs(b.back.left - b.root.left)).toBeLessThan(1)
    expect(Math.abs(b.next.right - b.root.right)).toBeLessThan(1)
    expect(b.dots.width).toBeGreaterThan(b.root.width * 0.7)
  })

  it('draws a bar per step sharing the row: unseen in the faint ink at 70%, seen in the cool mix, the shown one 6px in the selection colour', () => {
    const w = read.bars.map((x) => x.width)
    expect(Math.max(...w) - Math.min(...w)).toBeLessThan(1)
    expect(w[0]).toBeGreaterThan(60)
    const t = read.tones
    expect(read.fresh.map((x) => [x.bg, x.height])).toEqual([
      [t.soft, '4px'],
      [t.selected, '6px'],
      [t.faint70, '4px'],
      [t.faint70, '4px'],
      [t.faint70, '4px'],
    ])
    expect(read.bars.map((x) => [x.bg, x.height])).toEqual([
      [t.soft, '4px'],
      [t.selected, '6px'],
      [t.soft, '4px'],
      [t.soft, '4px'],
      [t.soft, '4px'],
    ])
  })

  it('keeps a seen bar at 3:1 on its surface in every palette, apart in colour from an unseen bar and in height from the chosen one', () => {
    expect(Object.keys(THEMES.timber).length).toBeGreaterThan(10)
    expect(read.painted.timber![0]!.painted).not.toBe(read.painted.kit![0]!.painted)
    for (const [name, [seen, chosen, unseen]] of Object.entries(read.painted)) {
      expect(seen!.ratio, `${name}: seen ${seen!.painted}`).toBeGreaterThanOrEqual(3)
      expect(unseen!.ratio, `${name}: unseen ${unseen!.painted}`).toBeGreaterThanOrEqual(3)
      expect(seen!.painted, `${name}: seen and unseen`).not.toBe(unseen!.painted)
      expect([seen!.height, chosen!.height, unseen!.height], name).toEqual(['4px', '6px', '4px'])
    }
  })

  it('draws Next in the primary tone and Back in none', () => {
    expect(read.primary).toEqual([false, true])
  })

  it('rings a seen round dot in the cool ink, and leaves the shown and unseen dots as they were', () => {
    expect(read.round.map((r) => r.seen)).toEqual([true, true, false, false, false])
    expect(read.round[0]!.border).toBe(read.tones.cool)
    expect(read.round[3]!.border).not.toBe(read.tones.cool)
  })
})
