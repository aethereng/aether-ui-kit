// @vitest-environment node
// Spinner's size given as a CSS length, mounted in a browser: the diameter the browser resolves and a stroke of an eighth
// of it rounded to a whole pixel, the same drawing a number of px gives. See browserPage.ts.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const SIZES = [7, 12, 14, 28] as const

const ENTRY = `
import { createApp, h } from 'vue'
import Spinner from '${partPath('Spinner.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 20px; display: flex; gap: 10px; font-size: 14px' }, [
    ${SIZES.map((s) => `h(Spinner, { class: 'n${s}', size: ${s} }), h(Spinner, { class: 'l${s}', size: '${s}px' })`).join(', ')},
    h(Spinner, { class: 'token', size: 'var(--aether-icon-size)' }),
    h(Spinner, { class: 'em', size: '2em' }),
  ]),
}).mount('#app')
`

type Drawn = { width: string; stroke: string }

describe('Spinner sized by a CSS length, mounted in a browser', () => {
  let drawn: Record<string, Drawn>
  beforeAll(async () => {
    drawn = await withPage(await bundle(ENTRY, 'aether-spinner--length'), async (page) =>
      (await page.evaluate(
        `Object.fromEntries([...document.querySelectorAll('.aether-spinner')].map((e) => { const s = getComputedStyle(e); return [[...e.classList].at(-1), { width: s.width, stroke: s.borderTopWidth }] }))`,
      )) as Record<string, Drawn>,
    )
  }, 90_000)

  it('draws a length as the number of the same px draws, the stroke rounded to a whole pixel', () => {
    for (const s of SIZES) {
      expect(drawn[`l${s}`], `${s}px`).toEqual(drawn[`n${s}`])
      expect(drawn[`n${s}`]!.stroke, `${s}`).toBe(`${Math.max(1, Math.round(s / 8))}px`)
    }
  })

  it('takes a token and a length in em, each at the diameter the browser resolves', () => {
    expect(drawn.token).toEqual({ width: '16px', stroke: '2px' })
    expect(drawn.em).toEqual({ width: '28px', stroke: '4px' })
  })
})
