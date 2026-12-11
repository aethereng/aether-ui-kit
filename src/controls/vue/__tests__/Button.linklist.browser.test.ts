// @vitest-environment node
// A list of links built from Button, mounted live in a browser: quiet block links in a nav, each a link named by its label
// and drawn the full width without a frame, the current page's link carrying aria-current="page" and the on wash, and the
// links reached by Tab and followed by Enter. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage, type Ax } from './browserPage'

/** A nav of three pages, the second the current one, between two buttons. */
const ENTRY = `
import { createApp, h } from 'vue'
import Button from '${partPath('Button.vue')}'
const pages = [['loads', 'Loads'], ['members', 'Members'], ['checks', 'Checks']]
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h('nav', { 'aria-label': 'Model', style: 'display: grid; gap: 2px; width: 240px' }, pages.map(([id, label]) =>
      h(Button, { id, href: '#' + id, variant: 'quiet', block: true, label, on: id === 'members', 'aria-current': id === 'members' ? 'page' : undefined }))),
    h('button', { id: 'after' }, 'after'),
  ]),
}).mount('#app')
`
type Look = { id: string; tag: string; href: string | null; current: string | null; inNav: boolean; width: number; border: string; background: string }
type Read = { looks: Look[]; navWidth: number; ax: Ax[]; steps: { step: string; focused: string; hash: string }[] }

describe('a list of links built from Button, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-button--quiet'), async (page) => {
      const looks = (await page.evaluate(`['loads', 'members', 'checks'].map((id) => { const e = document.getElementById(id); const s = getComputedStyle(e)
        return { id, tag: e.tagName, href: e.getAttribute('href'), current: e.getAttribute('aria-current'), inNav: !!e.closest('nav'),
          width: e.getBoundingClientRect().width, border: s.borderTopColor, background: s.backgroundColor } })`)) as Look[]
      const navWidth = (await page.evaluate(`document.querySelector('nav').getBoundingClientRect().width`)) as number
      const ax = await Promise.all(['loads', 'members', 'checks'].map((id) => page.ax(`#${id}`)))
      const steps: Read['steps'] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.id ?? '', hash: location.hash })`)) as { focused: string; hash: string }) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'Tab', 'Enter', 'Tab', 'Tab']) {
        await page.key(k)
        await state(k)
      }
      return { looks, navWidth, ax, steps }
    })
  }, 90_000)

  it('draws each page as a link in the nav, the current one alone carrying aria-current="page"', () => {
    expect(read.looks.map((l) => [l.id, l.tag, l.href, l.inNav])).toEqual([
      ['loads', 'A', '#loads', true],
      ['members', 'A', '#members', true],
      ['checks', 'A', '#checks', true],
    ])
    expect(read.looks.map((l) => l.current)).toEqual([null, 'page', null])
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value])).toEqual([
      ['link', 'Loads'],
      ['link', 'Members'],
      ['link', 'Checks'],
    ])
  })

  it('draws the links the full width with no frame, the current one in the on wash', () => {
    for (const l of read.looks) {
      expect(l.width, l.id).toBeCloseTo(read.navWidth, 0)
      expect(l.border, l.id).toBe('rgba(0, 0, 0, 0)')
    }
    const [loads, members] = read.looks
    expect(loads!.background).toBe('rgba(0, 0, 0, 0)')
    expect(members!.background).not.toBe('rgba(0, 0, 0, 0)')
  })

  it('reaches each link by Tab and follows it by Enter', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'loads', hash: '' },
      { step: 'Tab', focused: 'members', hash: '' },
      { step: 'Enter', focused: 'members', hash: '#members' },
      { step: 'Tab', focused: 'checks', hash: '#members' },
      { step: 'Tab', focused: 'after', hash: '#members' },
    ])
  })
})
