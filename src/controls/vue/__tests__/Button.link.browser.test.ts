// @vitest-environment node
// A Button given an href, mounted live in a browser: a link in the button's look, at the button's height beside one, read
// as a link, followed by Enter and not by Space, its target and rel the caller's, and a disabled one out of the tab order.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A button and three links on one line of text, as they stand in a toolbar that is not a flex row: a flex row would make
 *  each of them a block whatever its own display. */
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
  ]),
}).mount('#app')
`
type Read = {
  els: { id: string; tag: string; href: string | null; target: string | null; rel: string | null; type: string | null; height: number; display: string; ariaDisabled: string | null }[]
  ax: Ax[]
  steps: { step: string; focused: string; hash: string }[]
}

describe('a Button given an href, mounted in a browser', () => {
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
      return { els, ax, steps }
    })
  }, 90_000)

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
