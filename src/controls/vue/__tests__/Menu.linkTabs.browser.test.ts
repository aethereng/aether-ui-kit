// @vitest-environment node
// Menu link items and the browser's own ways with a link, mounted live in a browser: Ctrl+Enter and a Ctrl click open
// the link in a new tab and leave this page where it is, a middle click opens it in a new tab, a target of _blank opens
// one on Enter, and a right click reaches the link with its default untouched, so the browser shows its link menu.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Page } from './browserPage'

const ITEMS = [
  { id: 'docs', label: 'Docs', href: '#docs' },
  { id: 'src', label: 'Source', href: '#src', target: '_blank', rel: 'noopener' },
  { id: 'new', label: 'New model' },
]
const ENTRY = `
import { createApp, h } from 'vue'
import Menu from '${partPath('Menu.vue')}'
window.picked = []
window.menus = []
window.addEventListener('contextmenu', (e) => window.menus.push({ link: e.target.closest('a[href]')?.getAttribute('href') ?? null, prevented: e.defaultPrevented }))
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Menu, { label: 'Places', items: ${JSON.stringify(ITEMS)}, onSelect: (id) => window.picked.push(id) }),
  ]),
}).mount('#app')
`
type State = { open: boolean; hash: string; picked: string[] }
type Step = State & { step: string; opened: string[] }
type Read = { steps: Step[]; menus: { link: string | null; prevented: boolean }[] }

const STATE = `({ open: document.querySelector('[role="menu"]').matches(':popover-open'), hash: location.hash, picked: [...window.picked] })`

/** The tabs a step opened, waited for, as a tab is listed a moment after it opens; each step starts with none open. */
async function opened(page: Page, want: number): Promise<string[]> {
  for (let i = 0; i < 30; i++) {
    const tabs = await page.tabs()
    if (tabs.length >= want) return tabs.map((u) => u.slice(u.indexOf('#')))
    await new Promise((r) => setTimeout(r, 100))
  }
  return []
}

describe('Menu link items, with the browser’s own ways of opening a link', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-menu__item'), async (page) => {
      const steps: Step[] = []
      const openMenu = () => page.evaluate(`document.querySelector('.aether-menu__trigger').focus()`).then(() => page.key('ArrowDown'))
      const step = async (name: string, want: number, act: () => Promise<void>) => {
        await act()
        const tabs = await opened(page, want)
        await page.closeOtherTabs()
        steps.push({ step: name, opened: tabs, ...((await page.evaluate(STATE)) as State) })
      }
      await openMenu()
      await step('Ctrl+Enter', 1, () => page.key('Enter', 2))
      await openMenu()
      await step('Ctrl click', 1, () => page.pressOn('[data-mid="docs"]', 'left', 2))
      await openMenu()
      await step('middle click', 1, () => page.pressOn('[data-mid="src"]', 'middle'))
      await step('right click', 0, () => page.pressOn('[data-mid="docs"]', 'right'))
      await page.key('Escape')
      await openMenu()
      await page.key('ArrowDown')
      await step('Enter on a _blank link', 1, () => page.key('Enter'))
      return { steps, menus: (await page.evaluate('window.menus')) as Read['menus'] }
    })
  }, 90_000)

  it('opens the link in a new tab on Ctrl+Enter, and leaves this page where it is', () => {
    expect(read.steps[0]).toEqual({ step: 'Ctrl+Enter', opened: ['#docs'], open: false, hash: '', picked: ['docs'] })
  })

  it('opens the link in a new tab on a Ctrl click, and leaves this page where it is', () => {
    expect(read.steps[1]).toEqual({ step: 'Ctrl click', opened: ['#docs'], open: false, hash: '', picked: ['docs', 'docs'] })
  })

  it('opens the link in a new tab on a middle click', () => {
    expect([read.steps[2]!.opened, read.steps[2]!.hash]).toEqual([['#src'], ''])
  })

  it('lets a right click reach the link with its default untouched, so the browser shows its link menu', () => {
    expect(read.menus).toEqual([{ link: '#docs', prevented: false }])
    expect([read.steps[3]!.opened, read.steps[3]!.hash]).toEqual([[], ''])
  })

  it('opens a link whose target is _blank in a new tab on Enter', () => {
    expect([read.steps[4]!.opened, read.steps[4]!.hash, read.steps[4]!.open]).toEqual([['#src'], '', false])
  })
})
