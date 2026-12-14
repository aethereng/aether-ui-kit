// @vitest-environment node
// A Dialog placed in the top end corner, mounted live in a browser: it stands under the header's height with the gutter at
// the window's end, as tall as its content; it is modal as a centred one is (the page behind inert, a dialog named by its
// title); Escape closes it and so does a press outside it. A centred one stays centred. The page behind is dimmed in the
// theme's --aether-scrim, and a theme that sets the token moves the dim with it. See browserPage.ts for why this runs in
// Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Dialog from '${partPath('Dialog.vue')}'
const keys = ref(true)
const mid = ref(false)
window.log = []
createApp({
  render: () => h('div', [
    h('button', { id: 'behind' }, 'behind'),
    h(Dialog, { open: keys.value, title: 'Keyboard shortcuts', placement: 'top-end', maxWidth: '280px',
      'onUpdate:open': (v) => { window.log.push('keys ' + v); keys.value = v } }, () => h('p', 'Press ? to show this.')),
    h(Dialog, { open: mid.value, title: 'Middle', 'onUpdate:open': (v) => (mid.value = v) }, () => h('p', 'In the middle.')),
  ]),
}).mount('#app')
window.openMid = () => { mid.value = true }
window.openKeys = () => { keys.value = true }
// Dialog's root is a fragment (a comment stands before its <dialog>), so an id would not reach the element: found by class.
window.K = '.aether-dialog--top-end'
window.M = '.aether-dialog:not(.aether-dialog--top-end)'
`
type Box = { left: number; right: number; top: number; bottom: number; width: number }
type Dim = { backdrop: string; scrim: string }
type Read = { win: { w: number; h: number }; corner: Box; mid: Box; modal: boolean; behindFocus: string; ax: Ax; after: { esc: boolean; outside: boolean }; log: string[]; dim: Dim[]; closedHolds: number; midFocus: string }

/** In the page: the open corner dialog's backdrop colour, and the colour --aether-scrim resolves to on the page's root. */
const DIM = `(() => { const probe = document.createElement('i'); probe.style.color = 'var(--aether-scrim)'; document.body.append(probe)
  const read = { backdrop: getComputedStyle(document.querySelector(K), '::backdrop').backgroundColor, scrim: getComputedStyle(probe).color }
  probe.remove(); return read })()`

describe('a Dialog in the top end corner, mounted in a browser', () => {
  let read: Read
  let corners: { dialog: string; surface: string }
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-dialog--top-end'), async (page) => {
      const box = `(id) => { const r = document.querySelector(id).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width } }`
      const win = (await page.evaluate(`({ w: document.documentElement.clientWidth, h: innerHeight })`)) as Read['win']
      const corner = (await page.evaluate(`(${box})(K)`)) as Box
      // the dialog's corner beside the surface step it reads, resolved on a probe
      corners = (await page.evaluate(
        `(() => { const p = document.createElement('div'); p.style.borderRadius = 'var(--aether-radius-surface)'; document.body.append(p); const surface = getComputedStyle(p).borderTopLeftRadius; p.remove(); return { dialog: getComputedStyle(document.querySelector(K)).borderTopLeftRadius, surface } })()`,
      )) as { dialog: string; surface: string }
      const modal = (await page.evaluate(`document.querySelector(K).matches(':modal')`)) as boolean
      const behindFocus = (await page.evaluate(`(() => { document.getElementById('behind').focus(); return document.activeElement?.id ?? '' })()`)) as string
      const ax = await page.ax('.aether-dialog--top-end')
      // the kit's own scrim, then a dark theme's, set on the root as a host's theme block sets it
      const dim = [(await page.evaluate(DIM)) as Dim]
      await page.evaluate(`document.documentElement.style.setProperty('--aether-scrim', 'rgba(3, 7, 7, 0.55)'); true`)
      dim.push((await page.evaluate(DIM)) as Dim)
      await page.key('Escape')
      const esc = (await page.evaluate(`document.querySelector(K).open`)) as boolean
      // what the closed dialog still holds once Escape has closed it and the parent has taken the close
      const closedHolds = (await page.evaluate(`document.querySelector(K).childElementCount`)) as number
      await page.evaluate(`window.openKeys()`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => r(0)))`)
      // a press outside lands on the dialog element itself, at a point beyond its box
      await page.evaluate(`(() => { const d = document.querySelector(K); d.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 300 })) })()`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => r(0)))`)
      const outside = (await page.evaluate(`document.querySelector(K).open`)) as boolean
      await page.evaluate(`window.openMid()`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => r(0)))`)
      const mid = (await page.evaluate(`(${box})(M)`)) as Box
      const midFocus = (await page.evaluate(`document.activeElement?.closest(M) ? document.activeElement.className : 'outside'`)) as string
      return { win, corner, mid, modal, behindFocus, ax, after: { esc, outside }, log: (await page.evaluate('window.log')) as string[], dim, closedHolds, midFocus }
    })
  }, 90_000)

  it('rounds its corner at the surface step, as a card is', () => {
    expect(corners.surface).toBe('12px')
    expect(corners.dialog).toBe(corners.surface)
  })

  it('stands under the header’s height at the window’s end, with the gutter, as tall as its content', () => {
    expect(read.corner.top).toBeCloseTo(56, 0)
    expect(read.win.w - read.corner.right).toBeCloseTo(16, 0)
    // maxWidth bounds the content and padding; the 1 px border stands outside it on each side
    expect(read.corner.width).toBeCloseTo(282, 0)
    expect(read.corner.bottom).toBeLessThan(read.win.h / 2)
  })

  it('is modal: a dialog named by its title, the page behind it inert', () => {
    expect(read.modal).toBe(true)
    expect(read.behindFocus).not.toBe('behind')
    expect([read.ax?.role?.value, read.ax?.name?.value]).toEqual(['dialog', 'Keyboard shortcuts'])
  })

  it('dims the page behind in the theme’s --aether-scrim, which a dark theme moves', () => {
    expect(read.dim.map((d) => d.backdrop)).toEqual(read.dim.map((d) => d.scrim))
    expect(read.dim[1]!.backdrop).toBe('rgba(3, 7, 7, 0.55)')
    expect(read.dim[0]!.backdrop).not.toBe(read.dim[1]!.backdrop)
  })

  it('closes on Escape and on a press outside it, each asking the parent once', () => {
    expect(read.after).toEqual({ esc: false, outside: false })
    expect(read.log).toEqual(['keys false', 'keys false'])
  })

  it('holds nothing once closed', () => {
    expect(read.closedHolds).toBe(0)
  })

  it('opens with its own close button focused, its content drawn before the browser shows it', () => {
    expect(read.midFocus).toBe('aether-dialog__x')
  })

  it('leaves a dialog with no placement in the middle', () => {
    const gapL = read.mid.left
    const gapR = read.win.w - read.mid.right
    expect(Math.abs(gapL - gapR)).toBeLessThan(2)
  })
})
