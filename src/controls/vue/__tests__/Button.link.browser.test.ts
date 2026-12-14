// @vitest-environment node
// A Button given an href, mounted live in a browser: a link in the button's look, at the button's height beside one, read
// as a link, followed by Enter and not by Space, its target and rel the caller's, and a disabled one out of the tab order.
// Then a Button with variant link: no box, 2px each side, the primary tone's ink, underlined on hover, at the height of a
// button of its size, and a button to a screen reader unless it has an href.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A button and three links on one line of text, as they stand in a toolbar that is not a flex row: a flex row would make
 *  each of them a block whatever its own display. Under them a small button, a link look and one with an href, and a span
 *  in the ink the link look's rule names. */
const ENTRY = `
import { createApp, h } from 'vue'
import Button from '${partPath('Button.vue')}'
const pin = () => h('svg', { viewBox: '0 0 16 16', fill: 'currentColor' }, [h('circle', { cx: 8, cy: 8, r: 4 })])
createApp({
  render: () => h('div', { style: 'padding: 20px' }, [
    h(Button, { id: 'act', label: 'Act' }),
    h(Button, { id: 'notes', href: '#notes', label: 'Read the notes' }),
    h(Button, { id: 'source', href: '#source', target: '_self', rel: 'noopener', tone: 'primary', label: 'Source' }, { icon: pin }),
    h(Button, { id: 'later', href: '#later', label: 'Not yet', disabled: true }),
    h('button', { id: 'after' }, 'after'),
    h('div', { style: 'margin-top: 20px' }, [
      h(Button, { id: 'small', size: 'small', label: 'Small' }),
      h(Button, { id: 'look', variant: 'link', size: 'small', label: 'Stations in the table' }, { icon: pin }),
      h(Button, { id: 'lookhref', variant: 'link', href: '#look', label: 'Read the notes' }),
      h('span', { id: 'ink', style: 'color: color-mix(in srgb, var(--aether-warm) var(--aether-badge-bare-share), var(--aether-ink))' }, 'ink'),
    ]),
  ]),
}).mount('#app')
`
type Look = { id: string; tag: string; border: string; background: string; shadow: string; padding: string[]; height: number; color: string; line: string }
const LOOK = `(id) => { const e = document.getElementById(id), s = getComputedStyle(e)
  return { id, tag: e.tagName, border: s.borderTopColor, background: s.backgroundColor, shadow: s.boxShadow, padding: [s.paddingLeft, s.paddingRight],
    height: e.getBoundingClientRect().height, color: s.color, line: s.textDecorationLine } }`

type LinkRead = { rest: Look[]; hovered: Look; ink: string; icons: { token: string; look: number; source: number }; ax: Ax[] }
type Read = {
  els: { id: string; tag: string; href: string | null; target: string | null; rel: string | null; type: string | null; height: number; display: string; ariaDisabled: string | null }[]
  ax: Ax[]
  steps: { step: string; focused: string; hash: string }[]
  link: LinkRead
}

/** One page for the file: the href reads, the keys, then the link look at rest and under the mouse. */
let read: Read
beforeAll(async () => {
  read = await withPage(await bundle(ENTRY, 'aether-button'), async (page) => {
    const els = (await page.evaluate(`['act', 'notes', 'source', 'later'].map((id) => { const e = document.getElementById(id)
      return { id, tag: e.tagName, href: e.getAttribute('href'), target: e.getAttribute('target'), rel: e.getAttribute('rel'), type: e.getAttribute('type'),
        height: e.getBoundingClientRect().height, display: getComputedStyle(e).display, ariaDisabled: e.getAttribute('aria-disabled') } })`)) as Read['els']
    const ax = await Promise.all(['notes', 'source', 'later'].map((id) => page.ax(`#${id}`)))
    const steps: Read['steps'] = []
    const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ focused: document.activeElement?.id ?? '', hash: location.hash })`)) as { focused: string; hash: string }) })
    await page.evaluate(`document.getElementById('act').focus()`)
    for (const k of ['Tab', ' ', 'Enter', 'Tab', 'Enter', 'Tab']) {
      await page.key(k)
      await state(k)
    }
    const rest = (await page.evaluate(`['act', 'small', 'look', 'lookhref'].map(${LOOK})`)) as Look[]
    const ink = (await page.evaluate(`getComputedStyle(document.getElementById('ink')).color`)) as string
    const icons = (await page.evaluate(`({ token: getComputedStyle(document.documentElement).getPropertyValue('--aether-icon-size').trim(),
      look: document.querySelector('#look svg').getBoundingClientRect().width, source: document.querySelector('#source svg').getBoundingClientRect().width })`)) as LinkRead['icons']
    const linkAx = await Promise.all(['look', 'lookhref'].map((id) => page.ax(`#${id}`)))
    const box = (await page.evaluate(`(() => { const r = document.getElementById('look').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)) as number[]
    await page.hover(box[0]!, box[1]!)
    const hovered = (await page.evaluate(`(${LOOK})('look')`)) as Look
    return { els, ax, steps, link: { rest, hovered, ink, icons, ax: linkAx } }
  })
}, 90_000)

describe('a Button with variant link, mounted in a browser', () => {
  const at = (id: string) => read.link.rest.find((l) => l.id === id)!

  it('is a button to a screen reader, and a link where it has an href', () => {
    expect(read.link.ax.map((a) => [a?.role?.value, a?.name?.value])).toEqual([
      ['button', 'Stations in the table'],
      ['link', 'Read the notes'],
    ])
    expect([at('look').tag, at('lookhref').tag]).toEqual(['BUTTON', 'A'])
  })

  it('draws no box, 2px each side, where a button draws its edge and inset', () => {
    for (const id of ['look', 'lookhref']) {
      expect([id, at(id).border, at(id).background, at(id).shadow, at(id).padding]).toEqual([id, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', 'none', ['2px', '2px']])
    }
    expect(at('small').border, 'the negative arm: a small button keeps its edge').not.toBe('rgba(0, 0, 0, 0)')
    expect(at('small').padding).toEqual(['8px', '8px'])
  })

  it('draws its icon at the kit’s icon size, where a button draws its icon at 1em', () => {
    expect(`${read.link.icons.look}px`).toBe(read.link.icons.token)
    expect(read.link.icons.source, 'the negative arm: a button’s icon at its font').not.toBe(read.link.icons.look)
  })

  it('stands at the height of a button of its size', () => {
    expect(at('look').height).toBeCloseTo(at('small').height, 0)
    expect(at('lookhref').height).toBeCloseTo(at('act').height, 0)
  })

  it('draws its words in the primary tone at the bare share, underlined on hover', () => {
    expect([at('look').color, at('lookhref').color]).toEqual([read.link.ink, read.link.ink])
    expect(read.link.ink, 'the tone is not the ink a button draws in').not.toBe(at('act').color)
    expect([at('look').line, read.link.hovered.line]).toEqual(['none', 'underline'])
  })
})

describe('a Button given an href, mounted in a browser', () => {
  it('renders an <a> with the href, the caller’s target and rel, and no type', () => {
    const by = Object.fromEntries(read.els.map((e) => [e.id, e]))
    expect(by.act!.tag).toBe('BUTTON')
    expect([by.notes!.tag, by.notes!.href, by.notes!.type]).toEqual(['A', '#notes', null])
    expect([by.source!.target, by.source!.rel]).toEqual(['_self', 'noopener'])
  })

  it('stands at the button’s height beside a button, an icon link laid out as an icon button', () => {
    const by = Object.fromEntries(read.els.map((e) => [e.id, e]))
    expect(by.notes!.height).toBeCloseTo(by.act!.height, 0)
    expect(by.source!.height).toBeCloseTo(by.act!.height, 0)
    expect(by.notes!.display).toBe('inline-block')
    expect(by.source!.display).toBe('inline-flex')
  })

  it('drops the href of a disabled link and says it is disabled', () => {
    const later = read.els.find((e) => e.id === 'later')!
    expect([later.tag, later.href, later.ariaDisabled]).toEqual(['A', null, 'true'])
    expect(axProp(read.ax[2], 'disabled')).toBe(true)
  })

  it('is a link named by its label', () => {
    expect(read.ax.slice(0, 2).map((a) => [a?.role?.value, a?.name?.value])).toEqual([
      ['link', 'Read the notes'],
      ['link', 'Source'],
    ])
  })

  it('is followed by Enter and not by Space, and a disabled link is not a tab stop', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'notes', hash: '' },
      { step: ' ', focused: 'notes', hash: '' },
      { step: 'Enter', focused: 'notes', hash: '#notes' },
      { step: 'Tab', focused: 'source', hash: '#notes' },
      { step: 'Enter', focused: 'source', hash: '#source' },
      { step: 'Tab', focused: 'after', hash: '#source' },
    ])
  })
})
