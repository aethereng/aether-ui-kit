// @vitest-environment node
// Button's filled look and its touch size, mounted live in a browser: the filled button's ground, edge, words and weight
// against the plain one beside it, a primary button's weight, and the touch size's drawn height. See browserPage.ts for
// why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** A bar of buttons: a plain one, a filled one, a filled one with an icon, a filled warning one, a primary one, and the
 *  touch size labelled, with an icon and an icon alone. */
const ENTRY = `
import { createApp, h } from 'vue'
import Button from '${partPath('Button.vue')}'
const plus = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor' }, [h('path', { d: 'M8 3v10M3 8h10' })])
createApp({
  render: () => h('div', { style: 'padding: 20px; display: flex; gap: 6px; align-items: flex-start; background: var(--aether-surface)' }, [
    h(Button, { id: 'plain', label: 'Plain' }),
    h(Button, { id: 'filled', variant: 'filled', label: 'Share' }),
    h(Button, { id: 'filled-icon', variant: 'filled', label: 'Share' }, { icon: plus }),
    h(Button, { id: 'filled-warning', variant: 'filled', tone: 'warning', label: 'Check' }),
    h(Button, { id: 'filled-on', variant: 'filled', on: true, label: 'Layers' }),
    h(Button, { id: 'plain-on', on: true, label: 'Layers' }),
    h(Button, { id: 'filled-warning-on', variant: 'filled', tone: 'warning', on: true, label: 'Failed' }),
    h(Button, { id: 'primary', tone: 'primary', label: 'Run' }),
    h(Button, { id: 'touch', size: 'touch', label: 'Add' }),
    h(Button, { id: 'touch-icon', size: 'touch', label: 'Add' }, { icon: plus }),
    h(Button, { id: 'touch-alone', size: 'touch', label: 'Add', labelHidden: true }, { icon: plus }),
    h('div', { style: '--aether-button-filled-shadow: 0 4px 10px rgb(255, 0, 0)' }, [
      h(Button, { id: 'host-filled', variant: 'filled', label: 'Share' }),
      h(Button, { id: 'host-plain', label: 'Plain' }),
    ]),
  ]),
}).mount('#app')
`
const IDS = ['plain', 'filled', 'filled-icon', 'filled-warning', 'filled-on', 'plain-on', 'filled-warning-on', 'primary', 'touch', 'touch-icon', 'touch-alone', 'host-filled', 'host-plain']

type Look = { background: string; border: string; color: string; weight: string; shadow: string; height: number; width: number; textTop: number }
type Read = { looks: Record<string, Look>; tokens: Record<string, string> }

describe("Button's filled look and touch size, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-button'), async (page) => {
      const looks = (await page.evaluate(`Object.fromEntries(${JSON.stringify(IDS)}.map((id) => {
        const b = document.getElementById(id), s = getComputedStyle(b), r = b.getBoundingClientRect()
        const t = [...b.childNodes].find((n) => n.nodeType === 3 || (n.nodeType === 1 && n.textContent.trim() !== '' && !n.className.includes('icon')))
        const range = document.createRange(); if (t) range.selectNodeContents(t)
        return [id, { background: s.backgroundColor, border: s.borderTopColor, color: s.color, weight: s.fontWeight, shadow: s.boxShadow, height: r.height, width: r.width, textTop: t ? range.getBoundingClientRect().top - r.top : -1 }]
      }))`)) as Read['looks']
      const tokens = (await page.evaluate(`(() => {
        const p = document.createElement('i'); document.body.append(p)
        const read = (v) => { p.style.color = v; return getComputedStyle(p).color }
        return { fill: read('var(--aether-button-fill)'), line: read('var(--aether-line)'), ink: read('var(--aether-ink)'), warning: read('var(--aether-tone-warning)'),
          cool: read('var(--aether-cool)'), onFill: read('color-mix(in srgb, var(--aether-cool) 12%, var(--aether-button-fill))'),
          touch: getComputedStyle(document.documentElement).getPropertyValue('--aether-touch').trim(), strong: getComputedStyle(document.documentElement).getPropertyValue('--aether-weight-strong').trim() }
      })()`)) as Read['tokens']
      return { looks, tokens }
    })
  }, 90_000)

  it('draws a filled button on the raised ground, edged in the soft line, its words in the ink at the medium weight', () => {
    const { plain, filled } = read.looks
    expect(filled!.background).toBe(read.tokens.fill)
    expect(filled!.background).not.toBe(plain!.background)
    expect(filled!.border).toBe(read.tokens.line)
    expect(filled!.color).toBe(read.tokens.ink)
    expect(filled!.weight).toBe('500')
    expect(plain!.weight).toBe('400')
  })

  it('keeps the height of a plain button, with an icon too', () => {
    for (const id of ['filled', 'filled-icon']) expect(read.looks[id]!.height, id).toBeCloseTo(read.looks.plain!.height, 0)
  })

  it('draws a filled button that is on with the on edge and the on wash over the filled ground, in the filled ink and weight', () => {
    const { filled, 'filled-on': on, 'plain-on': plainOn } = read.looks
    expect(on!.border).toBe(read.tokens.cool)
    expect(on!.background).toBe(read.tokens.onFill)
    expect(on!.background).not.toBe(filled!.background)
    expect(on!.background).not.toBe(plainOn!.background)
    expect(on!.color).toBe(read.tokens.ink)
    expect(on!.weight).toBe('500')
  })

  it('leaves a filled button that is off on the filled ground and edge, and a warning button that is on in its tone', () => {
    expect(read.looks.filled!.background).toBe(read.tokens.fill)
    expect(read.looks.filled!.border).toBe(read.tokens.line)
    expect(read.looks['filled-warning-on']!.border).toBe(read.tokens.warning)
  })

  it("draws a filled button's shadow from --aether-button-filled-shadow, the surfaces' shadow by default", () => {
    const { plain, filled, 'host-filled': hostFilled } = read.looks
    expect(filled!.shadow).toBe(plain!.shadow)
    expect(hostFilled!.shadow).toContain('rgb(255, 0, 0)')
    expect(hostFilled!.shadow).not.toBe(filled!.shadow)
  })

  it('leaves a plain button on the surfaces\' shadow where a host sets the filled shadow', () => {
    expect(read.looks['host-plain']!.shadow).toBe(read.looks.plain!.shadow)
    expect(read.looks['host-plain']!.shadow).not.toContain('rgb(255, 0, 0)')
  })

  it('keeps a toned button in its tone', () => {
    expect(read.looks['filled-warning']!.border).toBe(read.tokens.warning)
    expect(read.looks['filled-warning']!.background).not.toBe(read.tokens.fill)
  })

  it("draws a primary button's words at the strong weight", () => {
    expect(read.looks.primary!.weight).toBe(read.tokens.strong)
  })

  it('draws the touch size at the touch height, its words in the middle, an icon alone a square of it', () => {
    const touch = parseFloat(read.tokens.touch!)
    expect(touch).toBeGreaterThan(read.looks.plain!.height)
    for (const id of ['touch', 'touch-icon', 'touch-alone']) expect(read.looks[id]!.height, id).toBeCloseTo(touch, 0)
    const words = read.looks.touch!
    expect(words.textTop).toBeGreaterThan(touch / 4)
    expect(read.looks['touch-alone']!.width).toBeCloseTo(touch, 0)
  })
})
