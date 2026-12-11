// @vitest-environment node
// Tabs, mounted live in a browser: one tab stop on the chosen tab, the arrows choosing as they move and wrapping past a
// disabled tab, Home and End, the panel following, the chosen tab read as selected and named with its count, its underline
// and ink in the cool colour, and with `fill` the tabs sharing the strip. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A strip of three tabs, the third disabled, a close button at its end, between two buttons. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Tabs from '${partPath('Tabs.vue')}'
const tab = ref('file')
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 360px' }, [
    h('button', { id: 'before' }, 'before'),
    h(Tabs, { label: 'Detail', fill: true, modelValue: tab.value, 'onUpdate:modelValue': (v) => (tab.value = v),
      tabs: [{ id: 'file', label: 'File' }, { id: 'chat', label: 'Agent', count: 3 }, { id: 'log', label: 'Log', disabled: true }] },
      { default: ({ tab }) => h('p', { id: 'pane' }, 'pane ' + tab), end: () => h('button', { id: 'close' }, 'Close') }),
    h('button', { id: 'after' }, 'after'),
  ]),
}).mount('#app')
`
type Step = { step: string; focused: string; selected: string; pane: string }
type Look = { color: string; shadow: string; width: number }
type Read = { steps: Step[]; ax: Ax[]; looks: Look[]; cool: string; faint: string }

describe('Tabs, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-tabs__tab'), async (page) => {
      const steps: Step[] = []
      const state = async (step: string) =>
        steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.id?.startsWith('aether-tabs') ? document.activeElement.textContent.trim() : document.activeElement?.id ?? '',
          selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.trim() ?? '', pane: document.getElementById('pane')?.textContent ?? '' })`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Tab']) {
        await page.key(k)
        await state(k)
      }
      const ax = await Promise.all([1, 2, 3].map((i) => page.ax(`[role="tab"]:nth-child(${i})`)))
      const looks = (await page.evaluate(`[...document.querySelectorAll('[role="tab"]')].map((t) => { const s = getComputedStyle(t)
        return { color: s.color, shadow: s.boxShadow, width: t.getBoundingClientRect().width } })`)) as Look[]
      const tone = async (v: string) => (await page.evaluate(`(() => { const p = document.createElement('i'); p.style.color = 'var(${v})'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c })()`)) as string
      return { steps, ax, looks, cool: await tone('--aether-cool'), faint: await tone('--aether-faint') }
    })
  }, 90_000)

  it('is one tab stop; the arrows choose as they move, wrap and skip the disabled tab; Home and End reach the ends', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'File', selected: 'File', pane: 'pane file' },
      { step: 'ArrowRight', focused: 'Agent 3', selected: 'Agent 3', pane: 'pane chat' },
      { step: 'ArrowRight', focused: 'File', selected: 'File', pane: 'pane file' },
      { step: 'ArrowLeft', focused: 'Agent 3', selected: 'Agent 3', pane: 'pane chat' },
      { step: 'Home', focused: 'File', selected: 'File', pane: 'pane file' },
      { step: 'End', focused: 'Agent 3', selected: 'Agent 3', pane: 'pane chat' },
      { step: 'Tab', focused: 'close', selected: 'Agent 3', pane: 'pane chat' },
    ])
  })

  it('reads each tab as a tab named by its label and count, the chosen one selected, the disabled one disabled', () => {
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value])).toEqual([
      ['tab', 'File'],
      ['tab', 'Agent 3'],
      ['tab', 'Log'],
    ])
    expect(read.ax.map((a) => axProp(a, 'selected'))).toEqual([false, true, false])
    expect(axProp(read.ax[2], 'disabled')).toBe(true)
  })

  it('draws the chosen tab in the cool ink with an underline in it, the others in the faint ink with none', () => {
    const [file, agent] = read.looks
    expect(agent!.color).toBe(read.cool)
    expect(agent!.shadow).toContain(read.cool)
    expect(agent!.shadow).toContain('-2px')
    expect(file!.color).toBe(read.faint)
    expect(file!.shadow).toContain('rgba(0, 0, 0, 0)')
  })

  it('with fill, shares the strip between the tabs', () => {
    const [a, b, c] = read.looks.map((l) => l.width)
    expect(b).toBeCloseTo(a!, 0)
    expect(c).toBeCloseTo(a!, 0)
    expect(a).toBeGreaterThan(60)
  })
})
