// @vitest-environment node
// A Dialog mounted live in a browser and taken across the width below which it is a sheet: on a phone's window it stands
// on the window's foot, the full width, its top corners rounded and its footer last; on a wider window it is the dialog
// in the middle as before, and it changes form while open when the window crosses the width. A caller moves the width
// with `sheetBelow`, and 0 keeps the dialog in the middle at every width. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Dialog from '${partPath('Dialog.vue')}'
const open = ref(true)
const below = ref(undefined)
window.log = []
createApp({
  render: () => h('div', [
    h(Dialog, { open: open.value, title: 'Run settings', sheetBelow: below.value,
      'onUpdate:open': (v) => { window.log.push(String(v)); open.value = v } },
      { default: () => h('p', { style: 'height: 160px; margin: 0' }, 'Body'),
        footer: () => [h('button', { id: 'cancel' }, 'Cancel'), h('button', { id: 'apply' }, 'Apply')] }),
  ]),
}).mount('#app')
window.setBelow = (v) => { below.value = v }
window.setOpen = (v) => { open.value = v }
window.D = '.aether-dialog'
`
type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number }
type Form = {
  win: { w: number; h: number }
  sheet: boolean
  open: boolean
  modal: boolean
  box: Box
  radius: { top: string; bottom: string }
  border: { top: string; side: string }
  foot: { last: boolean; bottom: number; widths: number[] }
}

/** In the page: the dialog's form, box, corners and borders, and where its footer stands. */
const FORM = `(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height } }
  const d = document.querySelector(D), s = getComputedStyle(d), foot = d.querySelector('.aether-dialog__foot')
  return { win: { w: document.documentElement.clientWidth, h: innerHeight }, sheet: d.classList.contains('aether-dialog--sheet'), open: d.open,
    modal: d.matches(':modal'), box: r(d), radius: { top: s.borderTopLeftRadius, bottom: s.borderBottomLeftRadius },
    border: { top: s.borderTopWidth, side: s.borderLeftWidth },
    foot: { last: d.lastElementChild === foot, bottom: foot ? r(foot).bottom : -1, widths: foot ? [...foot.children].map((c) => Math.round(c.getBoundingClientRect().width)) : [] } }
})()`
const frame = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'

describe('a Dialog across the width below which it is a sheet, mounted in a browser', () => {
  let read: { phone: Form; desk: Form; deskAgain: Form; callerWidth: Form; never: Form; afterEscape: Form; log: string[] }
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-dialog--sheet'),
      async (page) => {
        const form = async () => (await page.evaluate(FORM)) as Form
        // The sheet's moves under reduced motion, so each box reads where it settles.
        await page.media('prefers-reduced-motion', 'reduce')
        const phone = await form()
        // crossing the width while it is open
        await page.viewport(1024, 768)
        await page.evaluate(frame)
        const desk = await form()
        // the caller's width, above the window's
        await page.evaluate('window.setBelow(1100)')
        await page.evaluate(frame)
        const callerWidth = await form()
        await page.evaluate('window.setBelow(undefined)')
        await page.evaluate(frame)
        const deskAgain = await form()
        // 0 on a phone's window: the dialog in the middle
        await page.viewport(375, 812)
        await page.evaluate('window.setBelow(0)')
        await page.evaluate(frame)
        const never = await form()
        // Escape closes the sheet as it closes the dialog in the middle
        await page.evaluate('window.setBelow(undefined)')
        await page.evaluate(frame)
        await page.key('Escape')
        await page.evaluate(frame)
        const afterEscape = await form()
        return { phone, desk, deskAgain, callerWidth, never, afterEscape, log: (await page.evaluate('window.log')) as string[] }
      },
      { width: 375, height: 812 },
    )
  }, 90_000)

  it("is a sheet on a phone's window: on the window's foot, its full width, modal as ever", () => {
    const p = read.phone
    expect(p.win.w).toBe(375)
    expect([p.sheet, p.open, p.modal]).toEqual([true, true, true])
    expect([p.box.left, p.box.right, p.box.width, p.box.bottom]).toEqual([0, p.win.w, p.win.w, p.win.h])
  })

  it('rounds its top corners at the surface step and squares its foot, with a rule along its top only', () => {
    expect(read.phone.radius).toEqual({ top: '12px', bottom: '0px' })
    expect(read.phone.border).toEqual({ top: '1px', side: '0px' })
  })

  it('stands its footer last, on the window’s foot, its buttons sharing the row', () => {
    const f = read.phone.foot
    expect(f.last).toBe(true)
    expect(f.bottom).toBe(read.phone.win.h)
    expect(f.widths.length).toBe(2)
    expect(f.widths[0]).toBe(f.widths[1])
    expect(f.widths[0]).toBeGreaterThan(100)
  })

  it('is the dialog in the middle once the window is 768 px or wider, changing while it is open', () => {
    for (const d of [read.desk, read.deskAgain]) {
      // the window is past the width first: a desk read from a phone's window would prove nothing
      expect(d.win.w).toBe(1024)
      expect([d.sheet, d.open]).toEqual([false, true])
      expect(Math.abs(d.box.left - (d.win.w - d.box.right))).toBeLessThan(2)
      // maxWidth's 720 px and the 1 px border on each side
      expect(d.box.width).toBe(722)
      expect(d.radius).toEqual({ top: '12px', bottom: '12px' })
    }
  })

  it('takes the width a caller sets: a sheet below 1100 px on a 1024 px window', () => {
    expect(read.callerWidth.win.w).toBe(1024)
    expect([read.callerWidth.sheet, read.callerWidth.box.width, read.callerWidth.box.bottom]).toEqual([true, 1024, 768])
  })

  it("stays in the middle on a phone's window when the caller sets 0", () => {
    // the window is a phone's first, where the default would draw a sheet
    expect(read.never.win.w).toBe(375)
    expect(read.never.sheet).toBe(false)
    expect(read.never.box.bottom).toBeLessThan(read.never.win.h)
    expect(Math.abs(read.never.box.left - (read.never.win.w - read.never.box.right))).toBeLessThan(2)
  })

  it('closes on Escape, asking the parent once', () => {
    expect(read.afterEscape.open).toBe(false)
    expect(read.log).toEqual(['false'])
  })
})
