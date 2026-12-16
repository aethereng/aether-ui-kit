// @vitest-environment node
// The check a round and a square Checkbox draw, read as pixels in a browser: off it draws nothing, not even a dot at an
// end of its path, and on it draws. The check's path is drawn again in an image of its own with the stroke the page
// computed for it, at sixteen times its size, and the image's inked pixels are counted. See browserPage.ts for why this
// runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Checkbox from '${partPath('Checkbox.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 40px; display: flex; gap: 20px' },
    ['round', 'square'].flatMap((v) => [false, true].map((on) =>
      h(Checkbox, { variant: v, modelValue: on, class: v + '-' + (on ? 'on' : 'off'), label: v })))),
}).mount('#app')
`
const CASES = ['round-off', 'round-on', 'square-off', 'square-on'] as const

/** The inked pixels of a Checkbox's check, drawn alone from its computed stroke at 16 times the 16 px box. */
const INKED = (cls: string) => `(async () => {
  await new Promise((r) => setTimeout(r, 400))
  const svg = document.querySelector('.${cls} .aether-checkbox__check'), path = svg.querySelector('path'), c = getComputedStyle(path)
  const props = ['stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset']
  const style = props.map((p) => p + ':' + c.getPropertyValue(p)).join(';')
  const size = 256
  const markup = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="' + svg.getAttribute('viewBox') + '">'
    + '<path d="' + path.getAttribute('d') + '" pathLength="' + path.getAttribute('pathLength') + '" fill="none" stroke="black" style="' + style + '"/></svg>'
  const img = new Image()
  img.src = 'data:image/svg+xml,' + encodeURIComponent(markup)
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, size, size).data
  let n = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++
  return n })()`

describe('the check a round and a square Checkbox draw, read as pixels', () => {
  let inked: Record<string, number>
  beforeAll(async () => {
    inked = await withPage(await bundle(ENTRY, 'aether-checkbox'), async (page) => {
      const out: Record<string, number> = {}
      for (const cls of CASES) out[cls] = (await page.evaluate(INKED(cls))) as number
      return out
    })
  }, 90_000)

  for (const v of ['round', 'square']) {
    it(`${v}: draws no pixel of the check off, and draws it on`, () => {
      expect(inked[`${v}-off`]).toBe(0)
      expect(inked[`${v}-on`]).toBeGreaterThan(1000)
    })
  }
})
