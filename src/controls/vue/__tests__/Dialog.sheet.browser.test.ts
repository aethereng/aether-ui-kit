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
import SidePane from '${partPath('SidePane.vue')}'
const open = ref(false)
const below = ref(undefined)
const locked = ref(false)
window.log = []
createApp({
  render: () => h('div', [
    h('div', { style: 'position: relative; height: 300px' }, [h(SidePane, { label: 'Inspector' }, { peek: () => 'peek' })]),
    h(Dialog, { open: open.value, title: 'Run settings', sheetBelow: below.value, dismissible: !locked.value,
      'onUpdate:open': (v) => { window.log.push(String(v)); open.value = v } },
      { default: () => h('p', { style: 'height: 160px; margin: 0' }, 'Body'),
        footer: () => [h('button', { id: 'cancel' }, 'Cancel'), h('button', { id: 'apply' }, 'Apply')] }),
  ]),
}).mount('#app')
window.setBelow = (v) => { below.value = v }
window.setOpen = (v) => { open.value = v }
window.setLocked = (v) => { locked.value = v }
// what each press landed on, and each transform a drag gave the dialog
window.downs = []
document.addEventListener('pointerdown', (e) => window.downs.push(e.target.className || e.target.tagName), true)
window.pulls = []
new MutationObserver(() => window.pulls.push(document.querySelector('.aether-dialog').style.transform))
  .observe(document.querySelector('.aether-dialog'), { attributes: true, attributeFilter: ['style'] })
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
  /** Whether the head stands inside the sheet's handle, and whether the dialog draws a handle at all. */
  head: { inGrab: boolean; grabs: number }
  /** The close button's drawn width and height, and its mark's, with the mark's centre less the button's. */
  close: { box: number[]; mark: number[]; off: number[] } | null
}
type Bar = { width: string; height: string; radius: string; colour: string }
type Grab = { dialog: Box; borderTop: number; bar: Box; head: Box; title: Box; x: Box; style: Bar; paneStyle: Bar; line: string }
type Drag = { what: string; open: boolean; transform: string; deepest: number; downs: string[] }

/** In the page: the open sheet's handle, its head, the bar's look beside SidePane's bar, and the line colour resolved. */
const GRAB = `(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height } }
  const look = (el) => { const s = getComputedStyle(el); return { width: s.width, height: s.height, radius: s.borderTopLeftRadius, colour: s.backgroundColor } }
  const d = document.querySelector(D), bar = d.querySelector('.aether-sheet-grab__bar')
  const probe = document.createElement('i'); probe.style.color = 'var(--aether-line-strong)'; document.body.append(probe)
  const line = getComputedStyle(probe).color; probe.remove()
  return { dialog: r(d), borderTop: parseFloat(getComputedStyle(d).borderTopWidth), bar: r(bar), head: r(d.querySelector('.aether-dialog__head')),
    title: r(d.querySelector('h2')), x: r(d.querySelector('.aether-dialog__x')), style: look(bar),
    paneStyle: look(document.querySelector('.aether-side-pane .aether-sheet-grab__bar')), line }
})()`
/** The deepest a drag pulled the dialog, from the transforms it was given. */
const DEEPEST = `Math.max(0, ...window.pulls.map((t) => parseFloat(t.slice(t.indexOf('(') + 1)) || 0))`

/** In the page: the dialog's form, box, corners and borders, and where its footer stands. */
const FORM = `(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height } }
  const d = document.querySelector(D), s = getComputedStyle(d), foot = d.querySelector('.aether-dialog__foot')
  const x = d.querySelector('.aether-dialog__x')?.getBoundingClientRect(), m = d.querySelector('.aether-dialog__x svg')?.getBoundingClientRect()
  const close = x && m ? { box: [x.width, x.height], mark: [m.width, m.height], off: [m.left + m.width / 2 - x.left - x.width / 2, m.top + m.height / 2 - x.top - x.height / 2] } : null
  return { close, win: { w: document.documentElement.clientWidth, h: innerHeight }, sheet: d.classList.contains('aether-dialog--sheet'), open: d.open,
    modal: d.matches(':modal'), box: r(d), radius: { top: s.borderTopLeftRadius, bottom: s.borderBottomLeftRadius },
    border: { top: s.borderTopWidth, side: s.borderLeftWidth },
    foot: { last: d.lastElementChild === foot, bottom: foot ? r(foot).bottom : -1, widths: foot ? [...foot.children].map((c) => Math.round(c.getBoundingClientRect().width)) : [] },
    head: { inGrab: !!d.querySelector('.aether-sheet-grab > .aether-dialog__head'), grabs: d.querySelectorAll('.aether-sheet-grab').length } }
})()`
const frame = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'

describe('a Dialog across the width below which it is a sheet, mounted in a browser', () => {
  let read: { phone: Form; desk: Form; deskAgain: Form; callerWidth: Form; never: Form; afterEscape: Form; log: string[]; grab: Grab; drags: Drag[] }
  beforeAll(async () => {
    read = await withPage(
      await bundle(ENTRY, 'aether-dialog--sheet'),
      async (page) => {
        const form = async () => (await page.evaluate(FORM)) as Form
        // The sheet rises as it opens; under reduced motion it does not, so each box reads where it settles.
        await page.media('prefers-reduced-motion', 'reduce')
        await page.evaluate('window.setOpen(true)')
        await page.evaluate(frame)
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

        // the handle, on the sheet opened again
        await page.evaluate('window.setOpen(true)')
        await page.evaluate(frame)
        const grab = (await page.evaluate(GRAB)) as Grab
        const at = (sel: string) => page.evaluate(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`) as Promise<[number, number]>
        const drags: Drag[] = []
        const drag = async (what: string, from: string, by: number) => {
          await page.evaluate('window.pulls = []; window.downs = []; true')
          const p = await at(from)
          await page.drag(p, [p[0], p[1] + by])
          await page.evaluate(frame)
          const d = (await page.evaluate(`(() => { const d = document.querySelector(D); return { open: d.open, transform: d.style.transform } })()`)) as { open: boolean; transform: string }
          drags.push({ what, ...d, deepest: (await page.evaluate(DEEPEST)) as number, downs: (await page.evaluate('window.downs')) as string[] })
        }
        const half = grab.dialog.height / 2
        // the dialog's bar: SidePane's, behind it, comes first in the page
        const bar = '.aether-dialog .aether-sheet-grab__bar'
        await drag('bar pulled 60 px', bar, 60)
        await drag('bar tapped', bar, 2)
        await drag('title pulled past half', '.aether-dialog__head h2', half + 30)
        await page.evaluate('window.setLocked(true); window.setOpen(true)')
        await page.evaluate(frame)
        await drag('not dismissible, bar pulled past half', bar, half + 30)
        await page.evaluate('window.setLocked(false); window.setOpen(true)')
        await page.evaluate(frame)
        await drag('close button pressed', '.aether-dialog__x', 0)
        return { phone, desk, deskAgain, callerWidth, never, afterEscape, log: (await page.evaluate('window.log')) as string[], grab, drags }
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
    expect(read.log[0]).toBe('false')
  })

  it('draws a handle on the sheet only, the head standing inside it', () => {
    expect([read.phone.head, read.callerWidth.head]).toEqual([{ inGrab: true, grabs: 1 }, { inGrab: true, grabs: 1 }])
    for (const d of [read.desk, read.deskAgain, read.never]) expect(d.head).toEqual({ inGrab: false, grabs: 0 })
  })

  it('draws the bar 36 x 4 px, round, in the line colour, 8 px under the top and centred, over a 48 px head', () => {
    const g = read.grab
    expect(g.style).toEqual({ width: '36px', height: '4px', radius: '999px', colour: g.line })
    expect(g.bar.top - g.dialog.top - g.borderTop).toBe(8)
    expect(g.bar.left + g.bar.width / 2).toBe(g.dialog.left + g.dialog.width / 2)
    expect([g.head.top, g.head.height]).toEqual([g.bar.bottom, 48])
    expect(Math.abs(g.title.top + g.title.height / 2 - (g.head.top + 24))).toBeLessThan(1)
    expect([g.x.width, g.x.height]).toEqual([40, 40])
  })

  it('draws the close mark at the icon size in a button-height square, and two pixels larger in a 40 px square on the sheet', () => {
    expect(read.desk.close).toEqual({ box: [29, 29], mark: [16, 16], off: [0, 0] })
    expect(read.phone.close).toEqual({ box: [40, 40], mark: [18, 18], off: [0, 0] })
  })

  it("is the same bar as SidePane's sheet", () => {
    expect(read.grab.paneStyle).toEqual(read.grab.style)
  })

  it('springs back from a short pull, and a tap leaves it open', () => {
    const [pull, tap] = read.drags
    // the pull reached the sheet first: it moved with the pointer
    expect(pull!.deepest).toBeGreaterThan(50)
    expect([pull!.open, pull!.transform]).toEqual([true, ''])
    expect([tap!.open, tap!.deepest]).toEqual([true, 0])
  })

  it('closes when pulled down past half its height, from anywhere on its head', () => {
    const d = read.drags[2]!
    expect(d.downs).toEqual(['H2'])
    expect([d.open, d.deepest > read.grab.dialog.height / 2]).toEqual([false, true])
  })

  it('stays where it is when it is not dismissible', () => {
    const d = read.drags[3]!
    // the press landed on the bar, and the pointer went past half the sheet's height
    expect(d.downs).toEqual(['aether-sheet-grab__bar'])
    expect([d.open, d.deepest, d.transform]).toEqual([true, 0, ''])
  })

  it('leaves a press on the close button to the button: one ask, three in all with Escape and the pull', () => {
    expect(read.drags[4]!.open).toBe(false)
    expect(read.log).toEqual(['false', 'false', 'false'])
  })
})
