// @vitest-environment node
// A Tooltip given `term`, mounted live in a browser: words in a sentence, inline and wrapping with it, a tab stop that is not
// a button and that the tip describes, its tip shown by Tab, hover and a tap and hidden by Escape (focus staying) and by
// Shift+Tab, its underline dotted in the soft ink. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

/** A sentence in a narrow column, so the term's words run over two lines, between two buttons. */
const ENTRY = `
import { createApp, h } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h('p', { id: 'line', style: 'width: 220px; font-size: 14px' }, [
      'The check passes with ',
      h(Tooltip, { term: true, text: 'Governed by bending about the major axis.', 'data-term': 'u' }, () => 'utilisation 0.92 at member fourteen'),
      ' on the worst member.',
    ]),
    h('p', { id: 'short', style: 'font-size: 14px' }, [
      'It passes with ',
      h(Tooltip, { term: true, text: 'At member fourteen.', 'data-term': 's' }, () => '0.92'),
      ' on the worst member.',
    ]),
    h('button', { id: 'after' }, 'after'),
  ]),
}).mount('#app')
`
type Look = { tag: string; tabindex: string | null; role: string | null; display: string; lines: number; deco: string; style: string; color: string; soft: string; inP: boolean }
type Step = { step: string; focused: string; open: boolean }
type Ring = { focusVisible: boolean; width: number; before: number; after: number }
type Read = { look: Look; ax: Ax & { description?: { value: string } }; tip: { role: string | null; id: string; describedby: string | null }; steps: Step[]; ring: Ring }

/** In the page: the focused term's ring, and the room between the ring's outer edge and the nearest glyph of the words
 *  before and after it on its line, read from the glyphs' own boxes. */
const RING = `(() => { const t = document.querySelector('[data-term="s"]'), s = getComputedStyle(t), r = t.getBoundingClientRect()
  const reach = parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth)
  const glyph = (node, last) => { const i = last ? node.data.trimEnd().length - 1 : node.data.length - node.data.trimStart().length
    const g = document.createRange(); g.setStart(node, i); g.setEnd(node, i + 1); return g.getBoundingClientRect() }
  const words = (node, step) => { while (node && !(node.nodeType === 3 && node.data.trim())) node = node[step]; return node }
  const anchor = t.parentElement
  return { focusVisible: t.matches(':focus-visible'), width: parseFloat(s.outlineWidth),
    before: r.left - reach - glyph(words(anchor.previousSibling, 'previousSibling'), true).right,
    after: glyph(words(anchor.nextSibling, 'nextSibling'), false).left - (r.right + reach) } })()`

const TERM = '[data-term]'

describe('a Tooltip given term, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-tooltip__term'), async (page) => {
      const look = (await page.evaluate(`(() => { const t = document.querySelector('${TERM}'); const s = getComputedStyle(t)
        const p = document.createElement('i'); p.style.color = 'var(--aether-ink-soft)'; document.body.appendChild(p); const soft = getComputedStyle(p).color; p.remove()
        return { tag: t.tagName, tabindex: t.getAttribute('tabindex'), role: t.getAttribute('role'), display: s.display, lines: t.getClientRects().length,
          deco: s.textDecorationLine, style: s.textDecorationStyle, color: s.textDecorationColor, soft, inP: t.closest('p')?.id === 'line' } })()`)) as Look
      const open = `document.querySelector('[role="tooltip"]').matches(':popover-open')`
      const steps: Step[] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.id || document.activeElement?.dataset.term || '', open: ${open} })`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      await page.key('Tab')
      await state('Tab')
      const ax = (await page.ax(TERM)) as Read['ax']
      const tip = (await page.evaluate(`(() => { const t = document.querySelector('[role="tooltip"]'); return { role: t.getAttribute('role'), id: t.id, describedby: document.querySelector('${TERM}').getAttribute('aria-describedby') } })()`)) as Read['tip']
      for (const [k, mods, name] of [['Escape', 0, 'Escape'], ['Tab', 8, 'Shift+Tab'], ['Tab', 0, 'Tab'], ['Tab', 8, 'Shift+Tab']] as const) {
        await page.key(k, mods)
        await state(name)
      }
      // a pointer resting on the term, past the tooltip's 400 ms dwell, then leaving it
      await page.evaluate(`document.querySelector('${TERM}').dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, pointerType: 'mouse' })); new Promise((r) => setTimeout(r, 500))`)
      await state('hover')
      await page.evaluate(`document.querySelector('${TERM}').dispatchEvent(new PointerEvent('pointerleave', { bubbles: true, pointerType: 'mouse' }))`)
      await state('leave')
      // a finger: a tap is, in order, pointerenter, pointerdown, pointerup, pointerleave and the click that completes it. A
      // press with no pointerup leaves the long press's timer running, and on a loaded machine it opened the tip again
      // before the next read.
      const tap = `(() => { const t = document.querySelector('${TERM}'), touch = { bubbles: true, pointerType: 'touch' }
        for (const type of ['pointerenter', 'pointerdown', 'pointerup', 'pointerleave']) t.dispatchEvent(new PointerEvent(type, touch))
        t.click(); return true })()`
      await page.evaluate(tap)
      await state('tap')
      await page.evaluate(tap)
      await state('tap again')
      // the short term, reached by the keyboard so its ring is drawn
      await page.evaluate(`document.getElementById('after').focus()`)
      await page.key('Tab', 8)
      const ring = (await page.evaluate(RING)) as Ring
      return { look, ax, tip, steps, ring }
    })
  }, 90_000)

  it('is an inline span in the sentence that wraps with it', () => {
    expect([read.look.tag, read.look.display, read.look.inP]).toEqual(['SPAN', 'inline', true])
    expect(read.look.lines).toBeGreaterThan(1)
  })

  it('is a tab stop with no role, named by its words and described by the tip', () => {
    expect([read.look.tabindex, read.look.role]).toEqual(['0', null])
    expect(read.ax?.role?.value).not.toBe('button')
    expect(read.ax?.description?.value).toBe('Governed by bending about the major axis.')
    expect(read.tip.role).toBe('tooltip')
    expect(read.tip.describedby).toBe(read.tip.id)
  })

  it('leaves room between its focus ring and the words before and after it', () => {
    expect([read.ring.focusVisible, read.ring.width]).toEqual([true, 2])
    expect(read.ring.before).toBeGreaterThanOrEqual(2)
    expect(read.ring.after).toBeGreaterThanOrEqual(2)
  })

  it('draws a dotted underline in the soft ink', () => {
    expect([read.look.deco, read.look.style]).toEqual(['underline', 'dotted'])
    expect(read.look.color).toBe(read.look.soft)
  })

  it('shows the tip on Tab, hides it on Escape with focus staying, and on Shift+Tab; hover and a tap show it too', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'u', open: true },
      { step: 'Escape', focused: 'u', open: false },
      { step: 'Shift+Tab', focused: 'before', open: false },
      { step: 'Tab', focused: 'u', open: true },
      { step: 'Shift+Tab', focused: 'before', open: false },
      { step: 'hover', focused: 'before', open: true },
      { step: 'leave', focused: 'before', open: false },
      { step: 'tap', focused: 'before', open: true },
      { step: 'tap again', focused: 'before', open: false },
    ])
  })
})
