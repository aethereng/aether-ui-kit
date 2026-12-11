// @vitest-environment node
// Menu items that are links, with a second line, mounted live in a browser: a link item is an <a role="menuitem"> named by
// its label and described by its line, the arrows pass over a disabled link, Space neither follows it nor scrolls the page,
// Enter follows it and selects it, Escape closes. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ITEMS = [
  { id: 'new', label: 'New model' },
  { id: 'docs', label: 'Docs', line: 'The reference pages', href: '#docs' },
  { id: 'src', label: 'Source', href: '#src', target: '_self', rel: 'noopener' },
  { id: 'later', label: 'Later', line: 'Not yet', href: '#later', disabled: true },
]
/** The page runs taller than the window, so a Space that scrolls it shows in scrollY. */
const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
window.picked = []
createApp({
  render: () => h('div', { style: 'padding: 20px; height: 3000px' }, [
    h(Menu, { label: 'Places', items: ${JSON.stringify(ITEMS)}, onSelect: (id) => window.picked.push(id) }),
  ]),
}).mount('#app')
`
type El = { id: string; tag: string; href: string | null; target: string | null; rel: string | null; type: string | null; ariaDisabled: string | null }
type Step = { step: string; focused: string; open: boolean; hash: string; scrollY: number; picked: string[] }
type Look = { decoration: string; label: number; line: number; lineColour: string; soft: string; width: number; column: string }
type Read = { els: El[]; ax: (Ax & { description?: { value: string } })[]; steps: Step[]; look: Look }

const STATE = `({ focused: document.activeElement?.dataset?.mid ?? (document.activeElement?.className ?? ''), open: document.querySelector('[role="menu"]').matches(':popover-open'),
  hash: location.hash, scrollY: window.scrollY, picked: [...window.picked] })`

describe('Menu items that are links, with a second line, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__line'), async (page) => {
      const steps: Step[] = []
      const run = async (keys: string[]) => {
        for (const k of keys) {
          await page.key(k)
          steps.push({ step: k, ...((await page.evaluate(STATE)) as Omit<Step, 'step'>) })
        }
      }
      await page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`)
      await run(['ArrowDown', 'ArrowDown'])
      const els = (await page.evaluate(`[...document.querySelectorAll('[role="menuitem"]')].map((e) => ({ id: e.dataset.mid, tag: e.tagName,
        href: e.getAttribute('href'), target: e.getAttribute('target'), rel: e.getAttribute('rel'), type: e.getAttribute('type'), ariaDisabled: e.getAttribute('aria-disabled') }))`)) as El[]
      const ax = await Promise.all(ITEMS.map((i) => page.ax(`[data-mid="${i.id}"]`)))
      const look = (await page.evaluate(`(() => { const a = document.querySelector('[data-mid="docs"]'), l = a.querySelector('.aether-menu__label'), d = a.querySelector('.aether-menu__line')
        const p = document.createElement('i'); p.style.color = 'var(--aether-ink-soft)'; document.body.appendChild(p); const soft = getComputedStyle(p).color; p.remove()
        const of = (e, k) => (e ? getComputedStyle(e)[k] : null)
        return { decoration: of(a, 'textDecorationLine'), label: parseFloat(of(l, 'fontSize')), line: parseFloat(of(d, 'fontSize')),
          lineColour: of(d, 'color'), soft, width: a.getBoundingClientRect().width, column: of(a.querySelector('.aether-menu__text'), 'maxWidth') } })()`)) as Look
      await run([' ', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'Enter'])
      await run(['ArrowUp', 'Escape'])
      return { els, ax, steps, look }
    })
  }, 90_000)

  it('renders a link item as an <a> with its href, target and rel, and an action as a button', () => {
    const by = Object.fromEntries(read.els.map((e) => [e.id, e]))
    expect([by.new!.tag, by.new!.type, by.new!.href]).toEqual(['BUTTON', 'button', null])
    expect([by.docs!.tag, by.docs!.href, by.docs!.type]).toEqual(['A', '#docs', null])
    expect([by.src!.href, by.src!.target, by.src!.rel]).toEqual(['#src', '_self', 'noopener'])
  })

  it('drops the href of a disabled link item and says it is disabled', () => {
    const later = read.els.find((e) => e.id === 'later')!
    expect([later.tag, later.href, later.ariaDisabled]).toEqual(['A', null, 'true'])
    expect(axProp(read.ax[3], 'disabled')).toBe(true)
  })

  it('names an item by its label and describes it by its line', () => {
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value, a?.description?.value ?? ''])).toEqual([
      ['menuitem', 'New model', ''],
      ['menuitem', 'Docs', 'The reference pages'],
      ['menuitem', 'Source', ''],
      ['menuitem', 'Later', 'Not yet'],
    ])
  })

  it('draws the line under the label in the soft ink, smaller, and a link item without an underline', () => {
    expect(read.look.decoration).toBe('none')
    expect(read.look.lineColour).toBe(read.look.soft)
    expect(read.look.line).toBeLessThan(read.look.label)
    expect(read.look.width).toBeLessThan(320)
  })

  it('holds a long second line to the documentation panel’s 280 px column in a wide window', () => {
    expect(read.look.column).toBe('280px')
  })

  it('moves over a disabled link, holds Space, follows a link on Enter and selects it, and closes on Escape', () => {
    const at = (s: Step) => [s.step, s.focused, s.open, s.hash, s.scrollY, s.picked.join(',')]
    expect(read.steps.map(at)).toEqual([
      ['ArrowDown', 'new', true, '', 0, ''],
      ['ArrowDown', 'docs', true, '', 0, ''],
      [' ', 'docs', true, '', 0, ''],
      ['ArrowDown', 'src', true, '', 0, ''],
      ['ArrowDown', 'new', true, '', 0, ''],
      ['ArrowUp', 'src', true, '', 0, ''],
      ['ArrowUp', 'docs', true, '', 0, ''],
      ['Enter', 'aether-menu__trigger', false, '#docs', 0, 'docs'],
      ['ArrowUp', 'src', true, '#docs', 0, 'docs'],
      ['Escape', 'aether-menu__trigger', false, '#docs', 0, 'docs'],
    ])
  })
})

/** The gallery's example on a phone: a trigger 45 px in from the window's start, and a second line long enough to wrap. */
const PHONE = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
createApp({
  render: () => h('div', { style: 'padding: 0 45px' }, [
    h(Menu, { label: 'Documentation', items: [{ id: 'pop', label: 'The popover attribute', line: 'How the surface reaches the top layer and closes on a press outside', href: '#pop' }] }),
  ]),
}).mount('#app')
`

describe('a Menu with a long second line, in a window as wide as a phone', () => {
  let read: { vw: number; column: string; left: number; right: number }
  beforeAll(async () => {
    read = await withPage(
      await bundle(PHONE, 'aether-menu__line'),
      async (page) => {
        await page.clickOn('.aether-menu__trigger')
        return (await page.evaluate(`(() => { const m = document.querySelector('[role="menu"]'), r = m.getBoundingClientRect()
          return { vw: document.documentElement.clientWidth, column: getComputedStyle(m.querySelector('.aether-menu__text')).maxWidth, left: r.left, right: r.right } })()`)) as typeof read
      },
      { width: 360, height: 700 },
    )
  }, 90_000)

  it('holds the column to 65% of the window, so the surface leaves the page’s gutter at its end', () => {
    expect(read.vw).toBe(360)
    expect(read.column).toBe('234px')
    // opened at the trigger, 45 px in; at its end it leaves at least the gallery's 24 px gutter
    expect(read.left).toBeGreaterThanOrEqual(45)
    expect(read.vw - read.right).toBeGreaterThanOrEqual(24)
  })
})
