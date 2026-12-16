// @vitest-environment node
// Checkbox's three variants mounted live in a browser, each off, on, partly on and disabled: the box's shape, its ring
// off and its light on, the check drawn on and the bar drawn partly on, the focus ring on the box from the keyboard,
// Space pressing it, and a disabled one dimmed and taking no press. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Checkbox from '${partPath('Checkbox.vue')}'
const values = ref({})
window.__values = () => values.value
const VARIANTS = ['key', 'round', 'square']
const STATES = { off: { modelValue: false }, on: { modelValue: true }, mixed: { modelValue: false, mixed: true }, disabled: { modelValue: true, disabled: true } }
createApp({
  render: () => h('div', { style: 'padding: 40px; display: grid; grid-template-columns: repeat(4, 120px); gap: 20px' },
    VARIANTS.flatMap((v) => Object.entries(STATES).map(([s, p]) => {
      const key = v + '-' + s
      return h(Checkbox, { ...p, ...(v === 'key' ? {} : { variant: v }), class: key, label: key,
        modelValue: values.value[key] ?? p.modelValue, 'onUpdate:modelValue': (x) => (values.value = { ...values.value, [key]: x }) })
    }))),
}).mount('#app')
`
const VARIANTS = ['key', 'round', 'square'] as const
const STATES = ['off', 'on', 'mixed', 'disabled'] as const
type Look = { radius: string; shadow: string; image: string; check: string | null; glyph: string; glyphWidth: string; opacity: string; outline: string }

const LOOK = (cls: string) => `(() => { const b = document.querySelector('.${cls}'), key = b.querySelector('.aether-checkbox__key'), k = getComputedStyle(key)
  const check = b.querySelector('.aether-checkbox__check path'), glyph = getComputedStyle(b.querySelector('.aether-checkbox__glyph'))
  return { radius: k.borderRadius, shadow: k.boxShadow, image: k.backgroundImage, check: check && getComputedStyle(check).strokeDashoffset,
    glyph: glyph.transform, glyphWidth: glyph.width, opacity: getComputedStyle(b).opacity, outline: k.outlineStyle } })()`

describe("Checkbox's variants, mounted in a browser", () => {
  let looks: Record<string, Look>
  let focused: Record<string, Look>
  let values: Record<string, boolean>
  beforeAll(async () => {
    ;[looks, focused, values] = await withPage(await bundle(ENTRY, 'aether-checkbox'), async (page) => {
      const out: Record<string, Look> = {}
      const foc: Record<string, Look> = {}
      // a check is drawn along its path over a short transition; the reads wait it out
      await new Promise((r) => setTimeout(r, 400))
      for (const v of VARIANTS) for (const s of STATES) out[`${v}-${s}`] = (await page.evaluate(LOOK(`${v}-${s}`))) as Look
      for (const v of VARIANTS) {
        await page.evaluate(`document.querySelector('.${v}-mixed').focus()`)
        await page.key('Tab', 8)
        await page.key('Tab')
        foc[v] = (await page.evaluate(LOOK(`${v}-mixed`))) as Look
        await page.evaluate(`document.querySelector('.${v}-off').focus()`)
        await page.key(' ')
        await page.evaluate(`document.querySelector('.${v}-disabled').click()`)
      }
      // the values are a reactive proxy, which the page hands back only as plain data
      return [out, foc, (await page.evaluate('({ ...window.__values() })')) as Record<string, boolean>] as const
    })
  }, 90_000)

  it('draws today’s key unchanged: a pressed well off, a lit key with a dot on, no check', () => {
    expect(looks['key-off']!.shadow).toContain('inset')
    expect(looks['key-on']!.image).toContain('linear-gradient')
    expect(looks['key-on']!.check).toBeNull()
    expect(looks['key-on']!.glyph).toBe('matrix(1, 0, 0, 1, 0, 0)')
  })

  it('draws round as a circle and square with a smaller corner than the key', () => {
    expect(looks['round-off']!.radius).toBe('50%')
    expect(parseFloat(looks['square-off']!.radius)).toBeLessThan(parseFloat(looks['key-off']!.radius))
    expect(parseFloat(looks['square-off']!.radius)).toBeGreaterThan(0)
  })

  it('draws round and square off as a flat ring, and on as the light with a check and no dot', () => {
    for (const v of ['round', 'square']) {
      expect(looks[`${v}-off`]!.image, v).toBe('none')
      // one shadow, the ring: no comma between shadows, and no well pressed in
      expect(looks[`${v}-off`]!.shadow, v).toMatch(/ 0px 0px 0px 1\.5px inset$/)
      expect(looks[`${v}-off`]!.shadow, v).not.toContain(',')
      expect(looks[`${v}-off`]!.check, v).toBe('1px')
      expect(looks[`${v}-on`]!.image, v).toContain('linear-gradient')
      expect(looks[`${v}-on`]!.shadow, v).toBe('none')
      expect(looks[`${v}-on`]!.check, v).toBe('0px')
      expect(looks[`${v}-on`]!.glyph, v).toBe('matrix(0, 0, 0, 0, 0, 0)')
    }
  })

  it('draws every variant partly on with the bar and no check', () => {
    for (const v of VARIANTS) {
      const m = looks[`${v}-mixed`]!
      expect(m.glyph, v).toBe('matrix(1, 0, 0, 1, 0, 0)')
      expect(m.glyphWidth, v).not.toBe(looks[`${v}-on`]!.glyphWidth)
      if (v !== 'key') expect(m.check, v).toBe('1px')
    }
  })

  it('rings every variant’s box when the keyboard reaches it, and presses every variant on Space', () => {
    for (const v of VARIANTS) {
      expect(focused[v]!.outline, v).toBe('solid')
      expect(looks[`${v}-mixed`]!.outline, v).toBe('none')
      expect(values[`${v}-off`], v).toBe(true)
    }
  })

  it('dims every variant while disabled, and gives a disabled one no press', () => {
    for (const v of VARIANTS) {
      expect(looks[`${v}-disabled`]!.opacity, v).toBe('0.55')
      expect(values[`${v}-disabled`], v).toBeUndefined()
    }
  })
})
