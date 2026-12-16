// @vitest-environment node
// A Tooltip and a Menu on one button, mounted live in a browser: the Tooltip stands inside the Menu's #trigger slot around
// the button. Each surface sits by the button, the tip shows on hover while the menu is closed and stands down while it is
// open, stays down on the focus the menu hands back as it closes, shows on the next keyboard focus, and the button's
// aria-describedby names the tip and its aria-controls the menu. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, ref } from 'vue'
import Menu from '${partPath('Menu.vue')}'
import Tooltip from '${partPath('Tooltip.vue')}'
const tipText = ref('More actions')
window.setTip = (t) => (tipText.value = t)
createApp({
  render: () => h('div', { style: 'padding: 80px 200px' }, [
    h(Menu, { items: [{ id: 'docs', label: 'Docs' }, { id: 'theme', label: 'Theme' }] }, {
      trigger: ({ open, toggle, id }) => h(Tooltip, { text: tipText.value, placement: 'bottom' }, () =>
        h('button', { type: 'button', class: 'more', 'aria-label': 'More', 'aria-haspopup': 'menu', 'aria-expanded': String(open), 'aria-controls': id, onClick: toggle }, '...')),
    }),
  ]),
}).mount('#app')
`
type Box = { left: number; top: number; right: number; bottom: number } | null
type Shot = { tip: boolean; menu: boolean; focused: string; button: Box; tipBox: Box; menuBox: Box }
type Ids = { describedby: string | null; describedRole: string | null; controls: string | null; controlsRole: string | null; names: string; tipAnchor: string; menuAnchor: string }
type Read = { shots: Record<string, Shot>; ids: Ids }

const SHOT = `(() => { const tip = document.querySelector('[role="tooltip"]'), menu = document.querySelector('[role="menu"]'), b = document.querySelector('.more')
  const box = (e) => { if (!e.matches(':popover-open')) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) } }
  const r = b.getBoundingClientRect()
  return { tip: tip.matches(':popover-open'), menu: menu.matches(':popover-open'), focused: document.activeElement.dataset.mid || document.activeElement.className || '',
    button: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) }, tipBox: box(tip), menuBox: box(menu) } })()`
const IDS = `(() => { const b = document.querySelector('.more'), d = b.getAttribute('aria-describedby'), c = b.getAttribute('aria-controls')
  const tip = document.querySelector('[role="tooltip"]'), menu = document.querySelector('[role="menu"]')
  return { describedby: d, describedRole: d && document.getElementById(d)?.getAttribute('role'), controls: c, controlsRole: c && document.getElementById(c)?.getAttribute('role'),
    names: getComputedStyle(b).anchorName, tipAnchor: getComputedStyle(tip).positionAnchor, menuAnchor: getComputedStyle(menu).positionAnchor } })()`

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('a Tooltip and a Menu on one button, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-tooltip'), async (page) => {
      const shots: Record<string, Shot> = {}
      const shot = async (name: string) => (shots[name] = (await page.evaluate(SHOT)) as Shot)
      const at = (await page.evaluate(`(() => { const r = document.querySelector('.more').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)) as [number, number]
      await page.hover(at[0], at[1])
      await wait(600)
      await shot('hover, menu closed')
      await page.click(at[0], at[1])
      await shot('pressed, menu open')
      await page.hover(at[0] + 300, at[1])
      await page.hover(at[0], at[1])
      await wait(600)
      await shot('hover again, menu open')
      await page.key('Escape')
      await wait(50)
      await shot('Escape')
      // a popup that leaves focus on its trigger, as a Chip's disclosure does: only the attribute moves
      await page.evaluate(`document.querySelector('.more').setAttribute('aria-expanded', 'true')`)
      await wait(50)
      await shot('expanded, focus kept')
      await page.evaluate(`document.querySelector('.more').setAttribute('aria-expanded', 'false')`)
      await wait(50)
      await shot('collapsed, focus kept')
      // a button before the menu's, so a Tab from it reaches the menu's button
      await page.evaluate(`(() => { const b = document.createElement('button'); b.className = 'pre'; b.textContent = 'pre'; document.body.prepend(b); b.focus() })()`)
      await page.key('Tab')
      await shot('Tab after close')
      await page.key('Enter')
      await shot('Enter')
      // a tip whose words change after it is mounted, as a copy's do, wires the button again
      await page.key('Escape')
      await page.evaluate(`window.setTip('More actions, and the theme')`)
      await wait(50)
      const ids = (await page.evaluate(IDS)) as Ids
      return { shots, ids }
    })
  }, 90_000)

  it('shows the tip by the button on hover while the menu is closed', () => {
    const s = read.shots['hover, menu closed']!
    expect([s.tip, s.menu]).toEqual([true, false])
    expect(s.tipBox!.top - s.button!.bottom).toBeGreaterThanOrEqual(0)
    expect(s.tipBox!.top - s.button!.bottom).toBeLessThanOrEqual(12)
    expect(Math.abs((s.tipBox!.left + s.tipBox!.right) / 2 - (s.button!.left + s.button!.right) / 2)).toBeLessThanOrEqual(1)
  })

  it('hides the tip when a press opens the menu, and draws the menu by the button', () => {
    const s = read.shots['pressed, menu open']!
    expect([s.tip, s.menu, s.focused]).toEqual([false, true, 'docs'])
    expect(s.menuBox!.top - s.button!.bottom).toBeGreaterThanOrEqual(0)
    expect(s.menuBox!.top - s.button!.bottom).toBeLessThanOrEqual(12)
    expect(Math.abs(s.menuBox!.left - s.button!.left)).toBeLessThanOrEqual(8)
  })

  it('keeps the tip down while the menu is open, though the pointer rests on the button again', () => {
    expect([read.shots['hover again, menu open']!.tip, read.shots['hover again, menu open']!.menu]).toEqual([false, true])
  })

  it('keeps the tip down on the focus Escape hands back to the button, shows it on the next Tab, and hides it when Enter opens the menu', () => {
    expect([read.shots['Escape']!.tip, read.shots['Escape']!.menu, read.shots['Escape']!.focused]).toEqual([false, false, 'more'])
    expect([read.shots['Tab after close']!.tip, read.shots['Tab after close']!.focused]).toEqual([true, 'more'])
    expect([read.shots['Enter']!.tip, read.shots['Enter']!.menu, read.shots['Enter']!.focused]).toEqual([false, true, 'docs'])
  })

  it('stands the tip down while its trigger says it is expanded, though focus stays on the trigger, and keeps it down as that clears', () => {
    expect([read.shots['expanded, focus kept']!.tip, read.shots['expanded, focus kept']!.focused]).toEqual([false, 'more'])
    expect(read.shots['collapsed, focus kept']!.tip).toBe(false)
  })

  it('names the tip in aria-describedby and the menu in aria-controls, and anchors each surface by its own name on the button', () => {
    const i = read.ids
    expect([i.describedRole, i.controlsRole]).toEqual(['tooltip', 'menu'])
    expect(i.names.split(',').map((n) => n.trim()).sort()).toEqual([i.menuAnchor, i.tipAnchor].sort())
    expect(i.tipAnchor).not.toBe(i.menuAnchor)
  })
})
