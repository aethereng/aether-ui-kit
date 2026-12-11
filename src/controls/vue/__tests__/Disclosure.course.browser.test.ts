// @vitest-environment node
// Disclosure's quiet look and its native rendering, mounted live in a browser. The quiet toggle is a button as wide as its
// words, in the faint ink at 12.5 px, with no card round it. The native one is a details element: its summary is one tab
// stop, Enter and Space ask the caller (who may refuse), and a copy of its HTML put in the page with no script opens by
// itself. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A quiet panel, a native panel whose caller answers, and a native panel whose caller refuses, in a 400 px column. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Disclosure from '${partPath('Disclosure.vue')}'
const quiet = ref(false)
const native = ref(false)
createApp({
  render: () => h('div', { id: 'col', style: 'padding: 20px; width: 400px; display: flex; flex-direction: column; align-items: flex-start' }, [
    h('button', { id: 'before' }, 'before'),
    h(Disclosure, { id: 'quiet', variant: 'quiet', label: 'How it was solved', open: quiet.value, 'onUpdate:open': (v) => (quiet.value = v) },
      () => h('p', { id: 'quiet-body' }, 'quiet body')),
    h(Disclosure, { id: 'native', native: true, label: 'Assumptions', open: native.value, 'onUpdate:open': (v) => (native.value = v) },
      () => h('p', { id: 'native-body' }, 'native body')),
    h(Disclosure, { id: 'refused', native: true, label: 'Refused', open: false }, () => h('p', { id: 'refused-body' }, 'refused body')),
  ]),
}).mount('#app')
`
type Step = { step: string; focused: string; quiet: boolean; native: boolean; nativeShown: boolean }
type Look = { border: string; background: string; toggleWidth: number; labelWidth: number; colWidth: number; color: string; size: string; faint: string }
type Read = { steps: Step[]; ax: Ax[]; look: Look; refused: { open: boolean; shown: boolean; width: number }; saved: { tag: string; before: boolean | null; after: boolean; shown: boolean } }

describe('Disclosure, quiet and native, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-disclosure__toggle'), async (page) => {
      const steps: Step[] = []
      const state = async (step: string) =>
        steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.closest('[id]')?.id ?? '',
          quiet: document.querySelector('#quiet button').getAttribute('aria-expanded') === 'true',
          native: document.querySelector('#native').open ?? null,
          nativeShown: document.getElementById('native-body').checkVisibility() })`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'Enter', 'Tab', 'Enter', ' ', ' ']) {
        await page.key(k)
        await state(k)
      }
      const ax = [await page.ax('#quiet button'), await page.ax('#native summary')]
      const look = (await page.evaluate(`(() => { const q = document.getElementById('quiet'), t = q.querySelector('button'), s = getComputedStyle(q), ts = getComputedStyle(t)
        const p = document.createElement('i'); p.style.color = 'var(--aether-faint)'; document.body.appendChild(p); const faint = getComputedStyle(p).color; p.remove()
        return { border: s.borderTopWidth, background: s.backgroundColor, toggleWidth: t.getBoundingClientRect().width, labelWidth: q.querySelector('.aether-disclosure__labels').getBoundingClientRect().width,
          colWidth: document.getElementById('col').getBoundingClientRect().width, color: ts.color, size: ts.fontSize, faint } })()`)) as Look
      await page.evaluate(`document.querySelector('#refused summary')?.focus()`)
      await page.key('Enter')
      const refused = (await page.evaluate(`({ open: document.querySelector('#refused').open ?? null, shown: document.getElementById('refused-body').checkVisibility(), width: document.getElementById('refused').getBoundingClientRect().width })`)) as Read['refused']
      // the page as saved: the native panel's HTML, shut, put in a holder no script is bound to
      await page.evaluate(`(() => { const h = document.createElement('div'); h.id = 'saved'; h.innerHTML = document.getElementById('native').outerHTML.replace(' open=""', ''); document.body.appendChild(h); return true })()`)
      const before = (await page.evaluate(`document.querySelector('#saved details')?.open ?? null`)) as boolean | null
      if (before !== null) await page.clickOn('#saved summary')
      const saved = (await page.evaluate(`({ tag: document.querySelector('#saved > *').tagName, after: document.querySelector('#saved details')?.open ?? null, shown: document.querySelector('#saved #native-body')?.checkVisibility() ?? null })`)) as Omit<Read['saved'], 'before'>
      return { steps, ax, look, refused, saved: { ...saved, before } }
    })
  }, 90_000)

  it('takes the keys in order: the quiet toggle, then the native summary, each asking its caller', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'quiet', quiet: false, native: false, nativeShown: false },
      { step: 'Enter', focused: 'quiet', quiet: true, native: false, nativeShown: false },
      { step: 'Tab', focused: 'native', quiet: true, native: false, nativeShown: false },
      { step: 'Enter', focused: 'native', quiet: true, native: true, nativeShown: true },
      { step: ' ', focused: 'native', quiet: true, native: false, nativeShown: false },
      { step: ' ', focused: 'native', quiet: true, native: true, nativeShown: true },
    ])
  })

  it('reads the quiet toggle as a button and the summary as a disclosure, each named by its label and expanded', () => {
    expect([read.ax[0]?.role?.value, read.ax[0]?.name?.value, axProp(read.ax[0], 'expanded')]).toEqual(['button', 'How it was solved', true])
    expect(read.ax[1]?.name?.value).toBe('Assumptions')
    expect(axProp(read.ax[1], 'expanded')).toBe(true)
  })

  it('draws the quiet look with no card: no border or fill, the toggle as wide as its words, in the faint ink at 12.5 px', () => {
    expect(read.look.border).toBe('0px')
    expect(read.look.background).toBe('rgba(0, 0, 0, 0)')
    expect(read.look.toggleWidth).toBeLessThan(read.look.colWidth / 2)
    expect(read.look.toggleWidth).toBeGreaterThanOrEqual(read.look.labelWidth)
    expect(read.look.color).toBe(read.look.faint)
    expect(read.look.size).toBe('12.5px')
  })

  it('stays shut where its caller refuses, the browser\'s own toggle prevented, and fills its column while shut', () => {
    expect(read.refused).toEqual({ open: false, shown: false, width: 400 })
  })

  it('opens by itself in a page that holds its HTML and no script', () => {
    expect(read.saved).toEqual({ tag: 'DETAILS', before: false, after: true, shown: true })
  })
})
