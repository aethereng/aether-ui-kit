// @vitest-environment node
// Chip's options, mounted live in a browser: a chip on in its tone (edge and wash in the tone, words in the ink), a disabled
// chip with a hint that keeps its tab stop so the hint opens on focus and refuses a press, a disabled chip without one out of
// the tab order, and command chips that are plain buttons with no pressed state. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Chip from '${partPath('Chip.vue')}'
window.log = []
// A chip's line is its face's own; this one is taller than the test page's face, as a host's face may be, so a
// chip drawn by its content and padding alone would stand taller than the chip height.
document.head.insertAdjacentHTML('beforeend', '<style>.aether-chip { line-height: 18px }</style>')
const pick = ref('amend')
createApp({
  render: () => h('div', { style: 'padding: 40px 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h(Chip, { ariaLabel: 'Disposition', modelValue: pick.value, onToggle: (v) => { window.log.push('pick ' + v); pick.value = v },
      options: [{ value: 'accept', label: 'Accept', tone: 'success' }, { value: 'amend', label: 'Amend', tone: 'warning' }, { value: 'plain', label: 'Plain' }] }),
    h(Chip, { ariaLabel: 'Kinds', modelValue: new Set(['plain-on']), onToggle: (v) => window.log.push('kind ' + v),
      options: [{ value: 'plain-on', label: 'Plain on' }, { value: 'gone', label: 'Gone', disabled: true, hint: 'No longer in the model.' }, { value: 'off', label: 'Off', disabled: true }] }),
    h(Chip, { ariaLabel: 'Findings', command: true, modelValue: 'mat', onToggle: (v) => window.log.push('run ' + v),
      options: [{ value: 'mat', label: 'Material', count: 2 }, { value: 'combo', label: 'Combination', count: 1 }] }),
    h('button', { id: 'after' }, 'after'),
    h(Chip, { ariaLabel: 'Rows', variant: 'row', modelValue: 'row-on', options: [{ value: 'row-on', label: 'Row on' }] }),
    h(Chip, { ariaLabel: 'Hues', modelValue: new Set(['hue-on']),
      options: [{ value: 'hue-on', label: 'Hue on', color: 'rgb(200, 30, 120)' }, { value: 'hue-off', label: 'Hue off', color: 'rgb(200, 30, 120)' }] }),
  ]),
}).mount('#app')
`
type Look = { label: string; pressed: string | null; disabled: boolean; ariaDisabled: string | null; on: boolean; border: string; background: string; color: string; opacity: string; height: number; chipHeight: number; size: string; weight: string }
type Step = { step: string; focused: string; tip: boolean }
type Read = { looks: Look[]; tones: Record<string, string>; steps: Step[]; log: string[]; ax: Record<string, Ax> }

const label = (b: string) => `[...document.querySelectorAll('.aether-chip')].find((c) => c.textContent.trim().startsWith('${b}'))`

describe("Chip's options, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-chip'), async (page) => {
      const looks = (await page.evaluate(`[...document.querySelectorAll('.aether-chip')].map((c) => { const s = getComputedStyle(c)
        return { label: c.textContent.trim(), pressed: c.getAttribute('aria-pressed'), disabled: c.disabled, ariaDisabled: c.getAttribute('aria-disabled'), on: c.classList.contains('on'),
          border: s.borderTopColor, background: s.backgroundColor, color: s.color, opacity: s.opacity, height: c.getBoundingClientRect().height, size: s.fontSize, weight: s.fontWeight,
          chipHeight: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--aether-chip-height')) } })`)) as Look[]
      const tones = (await page.evaluate(`Object.fromEntries(['--aether-tone-warning', '--aether-tone-warning-wash', '--aether-selected', '--aether-selected-wash', '--aether-ink', '--aether-ink-soft'].map((v) => {
        const p = document.createElement('i'); p.style.color = 'var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return [v, c] }))`)) as Record<string, string>
      const steps: Step[] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.textContent.trim() || document.activeElement?.id || '',
        tip: [...document.querySelectorAll('[role="tooltip"]')].some((t) => t.matches(':popover-open')) })`)) as Omit<Step, 'step'>) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (let i = 0; i < 6; i++) {
        await page.key('Tab')
        await state('Tab')
      }
      await page.evaluate(`${label('Gone')}.click(); ${label('Off')}.click(); ${label('Material')}.click(); ${label('Accept')}.click()`)
      const log = (await page.evaluate('window.log')) as string[]
      const ax: Record<string, Ax> = {}
      for (const [k, sel] of [['gone', '.aether-chip[aria-disabled]'], ['material', '[aria-label="Findings"] .aether-chip']] as const) ax[k] = await page.ax(sel)
      return { looks, tones, steps, log, ax }
    })
  }, 90_000)

  const look = (l: string) => read.looks.find((x) => x.label.startsWith(l))!

  it('draws a pill chip at the chip height, border included, and leaves a row chip its own height', () => {
    const pills = read.looks.filter((x) => !x.label.startsWith('Row'))
    expect(pills.length).toBeGreaterThan(0)
    expect(pills[0]!.chipHeight).toBe(24)
    for (const p of pills) expect(p.height, p.label).toBeCloseTo(p.chipHeight, 1)
    expect(look('Row on').height).not.toBeCloseTo(look('Row on').chipHeight, 1)
  })

  it('draws a chip on in its tone: the edge in the tone, the wash the tone’s, the words in the ink', () => {
    const amend = look('Amend')
    expect([amend.on, amend.pressed]).toEqual([true, 'true'])
    expect(amend.border).toBe(read.tones['--aether-tone-warning'])
    expect(amend.background).toBe(read.tones['--aether-tone-warning-wash'])
    expect(amend.color).toBe(read.tones['--aether-ink'])
  })

  it('draws an untoned pill chip on with its words in the ink at 11 px and weight 500, its edge and wash in the selection colour', () => {
    const on = look('Plain on')
    expect(on.background).toBe(read.tones['--aether-selected-wash'])
    expect(on.border).toBe(read.tones['--aether-selected'])
    expect([on.color, on.size, on.weight]).toEqual([read.tones['--aether-ink'], '11px', '500'])
  })

  it('draws a pill chip off at the size and weight of one on, its words in the soft ink', () => {
    const off = look('Plain')
    expect([off.label, off.on]).toEqual(['Plain', false])
    expect([off.color, off.size, off.weight]).toEqual([read.tones['--aether-ink-soft'], '11px', '500'])
  })

  it('edges a chip on in its option colour, and leaves the same chip off with the plain edge', () => {
    const [on, off] = [look('Hue on'), look('Hue off')]
    expect([on.on, on.border, on.color]).toEqual([true, 'rgb(200, 30, 120)', 'rgb(200, 30, 120)'])
    expect([off.on, off.color]).toEqual([false, 'rgb(200, 30, 120)'])
    expect(off.border).not.toBe('rgb(200, 30, 120)')
  })

  it('leaves a row chip on in the ink at weight 600', () => {
    const row = look('Row on')
    expect([row.color, row.weight]).toEqual([read.tones['--aether-ink'], '600'])
  })

  it('keeps a disabled chip with a hint in the tab order, aria-disabled, its hint opening on focus; one without is out', () => {
    const gone = look('Gone')
    expect([gone.disabled, gone.ariaDisabled, gone.opacity]).toEqual([false, 'true', '0.5'])
    const off = look('Off')
    expect([off.disabled, off.ariaDisabled]).toEqual([true, null])
    expect(axProp(read.ax.gone, 'disabled')).toBe(true)
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'Accept', tip: false },
      { step: 'Tab', focused: 'Amend', tip: false },
      { step: 'Tab', focused: 'Plain', tip: false },
      { step: 'Tab', focused: 'Plain on', tip: false },
      { step: 'Tab', focused: 'Gone', tip: true },
      { step: 'Tab', focused: 'Material 2', tip: false },
    ])
  })

  it('draws command chips as buttons with no pressed state and no on look, a press reporting the chip', () => {
    const mat = look('Material')
    expect([mat.pressed, mat.on]).toEqual([null, false])
    expect(read.ax.material?.role?.value).toBe('button')
    expect(axProp(read.ax.material, 'pressed')).toBeUndefined()
  })

  it('refuses a press on either disabled chip and reports the others', () => {
    expect(read.log).toEqual(['run mat', 'pick accept'])
  })
})
