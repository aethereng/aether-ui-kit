// @vitest-environment node
// SidePane, mounted live in a browser and taken through three window widths: a column beside the main area at 1440 px,
// a panel at 1024 px that pushes the main area while it is out and hands focus back when Escape puts it in, and a sheet
// at 375 px whose handle is a focusable separator valued by each height's name, moved by keys, a drag and a tap, with
// its content hidden at the peek.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A positioned flex row 600 px tall: a main area holding the button that brings the panel out, and the pane. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import SidePane from '${partPath('SidePane.vue')}'
const open = ref(false)
const height = ref('peek')
window.forms = []
createApp({
  render: () => h('div', { id: 'row', style: 'position: relative; display: flex; height: 600px' }, [
    h('main', { id: 'main', style: 'flex: 1 1 auto; min-width: 0' }, [h('button', { id: 'opener', onClick: () => (open.value = !open.value) }, 'Results')]),
    h(SidePane, { id: 'pane', label: 'Inspector', open: open.value, height: height.value,
      'onUpdate:open': (v) => (open.value = v), 'onUpdate:height': (v) => (height.value = v), onForm: (f) => window.forms.push(f) },
      { peek: () => h('span', { id: 'peek' }, 'Deflection 19.4 mm at beam'),
        default: ({ form, close }) => h('div', [h('button', { id: 'inside' }, 'inside ' + form), h('button', { id: 'close', onClick: close }, 'Close')]) }),
  ]),
}).mount('#app')
`
type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number }
type Shot = { id: string; form: string; pane: Box; main: Box; row: Box; seen: string; grab: boolean; focused: string; height: string | null; radius: string; inside: string; transition: string }
type Read = {
  column: Shot
  panelIn: Shot
  panelOut: Shot
  afterEscape: Shot
  sheet: Shot
  keys: { key: string; shot: Shot }[]
  escapeSheet: Shot
  drags: { what: string; shot: Shot }[]
  forms: string[]
  axPane: Ax
  axGrab: Ax
  valuetext: string
}

const SHOT = `(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height } }
  const p = document.querySelector('aside'), s = getComputedStyle(p)
  return { id: p.id, form: p.dataset.form, pane: r(p), main: r(document.getElementById('main')), row: r(document.getElementById('row')), seen: s.visibility, grab: !!p.querySelector('[role="separator"]'),
    focused: document.activeElement?.id || document.activeElement?.getAttribute('role') || '', height: p.dataset.height ?? null,
    radius: s.borderTopLeftRadius, inside: getComputedStyle(document.getElementById('inside')).visibility, transition: s.transitionDuration }
})()`
const settle = 'new Promise((r) => setTimeout(() => r(true), 320))'

describe('SidePane, mounted in a browser at three widths', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-side-pane--sheet'),
      async (page) => {
        const shot = async () => (await page.evaluate(SHOT)) as Shot
        const column = await shot()

        await page.viewport(1024, 768)
        await page.evaluate(settle)
        const panelIn = await shot()
        await page.clickOn('#opener')
        await page.evaluate(settle)
        const panelOut = await shot()
        await page.evaluate(`document.getElementById('inside').focus()`)
        await page.key('Escape')
        await page.evaluate(settle)
        const afterEscape = await shot()

        // The sheet's moves under reduced motion, so each reads at once; the panel above moved with its slide.
        await page.media('prefers-reduced-motion', 'reduce')
        await page.viewport(375, 812)
        const sheet = await shot()
        const axPane = await page.ax('aside')
        const axGrab = await page.ax('[role="separator"]')
        /* The value text is read from the attribute: Chrome's DevTools tree gives a range's `valuetext` as empty
           whatever aria-valuetext says, as Player's test found for its seek line. */
        const valuetext = (await page.evaluate(`document.querySelector('[role="separator"]').getAttribute('aria-valuetext')`)) as string
        await page.evaluate(`document.querySelector('[role="separator"]').focus()`)
        const keys: { key: string; shot: Shot }[] = []
        for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' ']) {
          await page.key(key)
          keys.push({ key, shot: await shot() })
        }
        await page.evaluate(`document.getElementById('inside').focus()`)
        await page.key('Escape')
        const escapeSheet = await shot()

        const grabAt = async () => (await page.evaluate(`(() => { const b = document.querySelector('[role="separator"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`)) as [number, number]
        const drags: { what: string; shot: Shot }[] = []
        let at = await grabAt()
        await page.drag(at, [at[0], 40])
        drags.push({ what: 'peek dragged near the top', shot: await shot() })
        at = await grabAt()
        await page.drag(at, [at[0], 330])
        drags.push({ what: 'full dragged to the middle', shot: await shot() })
        at = await grabAt()
        await page.drag(at, [at[0] + 1, at[1] + 2])
        drags.push({ what: 'half tapped', shot: await shot() })
        at = await grabAt()
        await page.drag(at, [at[0], 560])
        drags.push({ what: 'full dragged near the foot', shot: await shot() })

        return { column, panelIn, panelOut, afterEscape, sheet, keys, escapeSheet, drags, forms: (await page.evaluate('window.forms')) as string[], axPane, axGrab, valuetext }
      },
      { width: 1440, height: 900 },
    )
  }, 60_000)

  it("takes the host's id on the pane itself, as a built app runs it", () => {
    expect(read.column.id).toBe('pane')
  })

  it('is a column 340 px wide beside the main area from 1280 px, and covers none of it', () => {
    const c = read.column
    expect(c.form).toBe('column')
    expect(c.pane.width).toBe(340)
    expect(c.main.width).toBe(c.row.width - 340)
    expect(c.main.right).toBeLessThanOrEqual(c.pane.left)
    expect([c.seen, c.grab]).toEqual(['visible', false])
  })

  it('is a panel at 1024 px, in until opened, then pushing the main area aside by its width', () => {
    expect([read.panelIn.form, read.panelIn.pane.width, read.panelIn.seen]).toEqual(['panel', 0, 'hidden'])
    expect(read.panelIn.main.width).toBe(read.panelIn.row.width)
    const o = read.panelOut
    expect([o.pane.width, o.seen]).toEqual([340, 'visible'])
    expect(o.main.width).toBe(o.row.width - 340)
    expect(o.main.right).toBeLessThanOrEqual(o.pane.left)
  })

  it('goes in on Escape from inside the panel, handing focus back to what brought it out', () => {
    expect([read.afterEscape.pane.width, read.afterEscape.seen, read.afterEscape.focused]).toEqual([0, 'hidden', 'opener'])
  })

  it('emits its form at mount and at each width crossed', () => {
    expect(read.forms).toEqual(['column', 'panel', 'sheet'])
  })

  it('is a sheet at 375 px over the holder\'s foot, its peek 56 px tall with its content hidden', () => {
    const s = read.sheet
    expect([s.form, s.height, s.seen, s.inside]).toEqual(['sheet', 'peek', 'visible', 'hidden'])
    expect([s.pane.height, s.pane.bottom, s.pane.width]).toEqual([56, s.row.bottom, s.row.width])
    expect(s.radius).toBe('12px')
    expect(s.transition).toBe('0s')
  })

  it("names the pane as a landmark and its handle as a focusable separator whose value is the height's name", () => {
    expect([read.axPane?.role?.value, read.axPane?.name?.value]).toEqual(['complementary', 'Inspector'])
    expect([read.axGrab?.role?.value, read.axGrab?.name?.value]).toEqual(['separator', 'Inspector height'])
    expect([axProp(read.axGrab, 'focusable'), axProp(read.axGrab, 'valuemin'), axProp(read.axGrab, 'valuemax'), read.valuetext]).toEqual([true, 0, 2, 'Peek'])
  })

  it('moves between its three heights by key: Up, Down, Home, End, and Enter and Space stepping round', () => {
    const half = read.sheet.row.height / 2
    const full = read.sheet.row.height
    expect(read.keys.map((k) => [k.key, k.shot.height, k.shot.pane.height])).toEqual([
      ['ArrowUp', 'half', half],
      ['ArrowUp', 'full', full],
      ['ArrowUp', 'full', full],
      ['ArrowDown', 'half', half],
      ['Home', 'peek', 56],
      ['End', 'full', full],
      ['Enter', 'peek', 56],
      [' ', 'half', half],
    ])
    expect(read.keys.find((k) => k.shot.height === 'full')!.shot.radius).toBe('0px')
    expect(read.keys.every((k) => k.shot.focused === 'separator')).toBe(true)
  })

  it('comes down to its peek on Escape from inside, with focus on the handle', () => {
    expect([read.escapeSheet.height, read.escapeSheet.focused]).toEqual(['peek', 'separator'])
  })

  it('settles a drag at the nearest height, and steps up on a tap', () => {
    expect(read.drags.map((d) => [d.what, d.shot.height])).toEqual([
      ['peek dragged near the top', 'full'],
      ['full dragged to the middle', 'half'],
      ['half tapped', 'full'],
      ['full dragged near the foot', 'peek'],
    ])
  })
})
