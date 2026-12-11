// @vitest-environment node
// Button's quiet look, mounted live in a browser: no border, background or shadow at rest, the on wash and the focus ring
// still drawn, a tone's ink kept, a primary button's fill kept, and the rows of a list that open one case at a time by keys.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A close button, a quiet danger and a quiet primary, and three frameless rows that each open their case's editor. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import Button from '${partPath('Button.vue')}'
const open = ref('')
const x = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6' }, [h('path', { d: 'M4 4l8 8M12 4l-8 8' })])
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 320px' }, [
    h(Button, { id: 'plain', label: 'Plain' }),
    h(Button, { id: 'close', variant: 'quiet', label: 'Close', labelHidden: true }, { icon: x }),
    h(Button, { id: 'clear', variant: 'quiet', tone: 'danger', label: 'Clear' }),
    h(Button, { id: 'save', variant: 'quiet', tone: 'primary', label: 'Save' }),
    ...['dead', 'imposed', 'wind'].map((c) => h(Button, { id: c, variant: 'quiet', block: true, label: c, on: open.value === c,
      'aria-expanded': String(open.value === c), onClick: () => { open.value = open.value === c ? '' : c } })),
  ]),
}).mount('#app')
`

type Look = { id: string; border: string; borderColor: string; background: string; shadow: string; color: string; outline: string; width: number }
type Read = { rest: Look[]; surface: string; danger: string; steps: { step: string; focused: string; expanded: (string | null)[]; look: Look }[]; ax: Ax[] }

const look = `(id) => { const e = document.getElementById(id), s = getComputedStyle(e)
  return { id, border: s.borderTopWidth, borderColor: s.borderTopColor, background: s.backgroundColor, shadow: s.boxShadow, color: s.color,
    outline: s.outlineStyle === 'none' ? 'none' : s.outlineStyle + ' ' + s.outlineWidth, width: e.getBoundingClientRect().width } }`

describe("Button's quiet look, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-button--quiet'), async (page) => {
      const rest = (await page.evaluate(`['plain', 'close', 'clear', 'save', 'dead'].map(${look})`)) as Look[]
      const token = (name: string) => page.evaluate(`(() => { const e = document.createElement('i'); e.style.color = 'var(${name})'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`) as Promise<string>
      const steps: Read['steps'] = []
      const state = async (step: string) =>
        steps.push({
          step,
          ...((await page.evaluate(`(() => { const f = document.activeElement?.id ?? ''; return { focused: f, expanded: ['dead', 'imposed', 'wind'].map((c) => document.getElementById(c).getAttribute('aria-expanded')), look: (${look})(f) } })()`)) as Omit<Read['steps'][0], 'step'>),
        })
      await page.evaluate(`document.getElementById('save').focus()`)
      for (const k of ['Tab', 'Enter', 'Tab', ' ', 'Enter']) {
        await page.key(k)
        await state(k)
      }
      const ax = await Promise.all(['close', 'clear', 'dead', 'imposed'].map((id) => page.ax(`#${id}`)))
      return { rest, surface: await token('--aether-surface'), danger: await token('--aether-tone-danger'), steps, ax }
    })
  }, 90_000)

  it('draws a quiet button with no visible border, no background and no shadow, where a plain one has all three', () => {
    const by = Object.fromEntries(read.rest.map((l) => [l.id, l]))
    expect(by.plain!.borderColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(by.plain!.shadow).not.toBe('none')
    for (const id of ['close', 'clear', 'dead']) {
      expect(by[id]!.borderColor, id).toBe('rgba(0, 0, 0, 0)')
      expect(by[id]!.background, id).toBe('rgba(0, 0, 0, 0)')
      expect(by[id]!.shadow, id).toBe('none')
    }
  })

  it('keeps a tone’s ink, and a primary button’s fill', () => {
    const by = Object.fromEntries(read.rest.map((l) => [l.id, l]))
    expect(by.clear!.color).toBe(read.danger)
    expect(by.save!.background).not.toBe('rgba(0, 0, 0, 0)')
  })

  it('draws a quiet row the full width, the open one in the on wash, and rings the focused one', () => {
    const opened = read.steps.find((s) => s.step === 'Enter')!.look
    expect(opened.id).toBe('dead')
    expect(opened.background).not.toBe('rgba(0, 0, 0, 0)')
    expect(opened.background).not.toBe(read.surface)
    expect(opened.borderColor).toBe('rgba(0, 0, 0, 0)')
    expect(opened.outline).toBe('solid 2px')
    expect(opened.width).toBeGreaterThan(250)
    const closed = read.steps.find((s) => s.step === 'Tab' && s.focused === 'imposed')!.look
    expect(closed.background).toBe('rgba(0, 0, 0, 0)')
  })

  it('opens one row at a time by Enter and Space, and tells it by aria-expanded', () => {
    expect(read.steps.map(({ step, focused, expanded }) => ({ step, focused, expanded }))).toEqual([
      { step: 'Tab', focused: 'dead', expanded: ['false', 'false', 'false'] },
      { step: 'Enter', focused: 'dead', expanded: ['true', 'false', 'false'] },
      { step: 'Tab', focused: 'imposed', expanded: ['true', 'false', 'false'] },
      { step: ' ', focused: 'imposed', expanded: ['false', 'true', 'false'] },
      { step: 'Enter', focused: 'imposed', expanded: ['false', 'false', 'false'] },
    ])
  })

  it("is a button named by its label, a row's state its expanded", () => {
    expect(read.ax.map((a) => a?.role?.value)).toEqual(['button', 'button', 'button', 'button'])
    expect(read.ax.map((a) => a?.name?.value)).toEqual(['Close', 'Clear', 'dead', 'imposed'])
    expect(axProp(read.ax[3], 'expanded')).toBe(false)
  })
})
