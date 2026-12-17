// @vitest-environment node
// A Tooltip whose slot is a kit Button wrapped in a span of the caller's, and one whose slot is the Button itself, mounted
// live in a browser: in both the Button is the element the tip describes and the one its surface is anchored to, and
// the wrapping span is neither. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import Tooltip from '${partPath('Tooltip.vue')}'
import Button from '${partPath('Button.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 60px; display: flex; gap: 200px' }, [
    h(Tooltip, { text: 'Writes the model to its file' }, () =>
      h('span', { id: 'wrap', class: 'wrap' }, [h(Button, { id: 'wrapped' }, () => 'Save')])),
    h(Tooltip, { text: 'Opens a model from a file' }, () => h(Button, { id: 'direct' }, () => 'Open')),
  ]),
}).mount('#app')
`
type Node = { describedby: string | null; anchorName: string }
type Side = { tip: string; open: boolean; control: Node; wrapper?: Node; description?: string; below: boolean }

/** In the page, after keyboard focus has opened the tip of the Tooltip around `control`: the tip's id and whether it is
 *  open, the control's and the wrapper's described-by and anchor name, and whether the open tip sits below the control. */
const READ = (control: string, wrapper?: string) => `(() => {
  const c = document.getElementById('${control}'), tip = c.closest('.aether-tooltip__anchor').querySelector('[role="tooltip"]')
  const node = (el) => ({ describedby: el.getAttribute('aria-describedby'), anchorName: getComputedStyle(el).anchorName })
  const w = ${wrapper ? `document.getElementById('${wrapper}')` : 'null'}
  return { tip: tip.id, open: tip.matches(':popover-open'), control: node(c), ...(w ? { wrapper: node(w) } : {}),
    below: tip.getBoundingClientRect().top >= c.getBoundingClientRect().bottom } })()`

describe('a Tooltip around a wrapped Button, mounted in a browser', () => {
  let read: { wrapped: Side; direct: Side }
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const side = async (control: string, wrapper?: string): Promise<Side> => {
        await page.evaluate(`document.getElementById('${control}').focus()`)
        await page.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`)
        const s = (await page.evaluate(READ(control, wrapper))) as Side
        const ax = (await page.ax(`#${control}`)) as Ax & { description?: { value: string } }
        return { ...s, description: ax?.description?.value }
      }
      // Keyboard focus: a Tab into the page first, so the focus calls below are seen as the keyboard's.
      await page.key('Tab')
      return { wrapped: await side('wrapped', 'wrap'), direct: await side('direct') }
    })
  }, 90_000)

  it('describes the wrapped Button by the tip, and reads it so', () => {
    const { wrapped } = read
    expect(wrapped.open, 'precondition: keyboard focus opened the tip').toBe(true)
    expect(wrapped.control.describedby).toBe(wrapped.tip)
    expect(wrapped.description).toBe('Writes the model to its file')
  })

  it('leaves the wrapping span undescribed and unanchored', () => {
    expect(read.wrapped.wrapper).toEqual({ describedby: null, anchorName: 'none' })
  })

  it('anchors the open tip to the wrapped Button, below it', () => {
    expect(read.wrapped.control.anchorName).toBe(`--${read.wrapped.tip}`)
    expect(read.wrapped.below).toBe(true)
  })

  it('describes and anchors a Button that is the slot itself, as before', () => {
    const { direct } = read
    expect(direct.open, 'precondition: keyboard focus opened the tip').toBe(true)
    expect(direct.control.describedby).toBe(direct.tip)
    expect(direct.description).toBe('Opens a model from a file')
    expect(direct.control.anchorName).toBe(`--${direct.tip}`)
  })
})
