// @vitest-environment node
// FileDrop mounted live in a browser: its file input named by its label with accept and multiple on it, reached by Tab and
// opened by Enter, Space, a click on the label and open(); files dropped on the zone emitted as a choice is, the drag-over
// look drawn in the selection colour while files are held over it, and the names read by a polite live region. A test
// cannot open the OS chooser, so each opening is read as the click the input receives, its default prevented.
// See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const ENTRY = `
import { createApp, h } from 'vue'
import FileDrop from '${partPath('FileDrop.vue')}'
const got = (window.__got = [])
const on = (part) => (files) => got.push({ part, names: files.map((f) => f.name) })
createApp({
  render: () => h('div', { style: 'padding: 20px; width: 520px' }, [
    h('button', { id: 'before' }, 'before'),
    h(FileDrop, { id: 'one', ref: (c) => (window.__one = c), label: 'Open a model file', accept: '.json,application/json', dropText: 'or drop one here', onChoose: on('one') }),
    h(FileDrop, { id: 'many', label: 'Add drawings', multiple: true, onChoose: on('many') }),
    h(FileDrop, { id: 'off', label: 'Closed', disabled: true, onChoose: on('off') }),
    h('button', { id: 'after' }, 'after'),
  ]),
}).mount('#app')
`

/** In the page: a drag event carrying `dt` fired at an element, and whether its default was prevented. */
const FIRE = `window.__fire = (el, type, dt) => { const e = new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented }
window.__files = (...names) => { const dt = new DataTransfer(); for (const n of names) dt.items.add(new File(['{}'], n, { type: 'application/json' })); return dt }
window.__look = (id) => { const s = getComputedStyle(document.getElementById(id)); return { over: document.getElementById(id).classList.contains('aether-file-drop--over'), border: s.borderTopColor, background: s.backgroundColor } }
true`

type Look = { over: boolean; border: string; background: string }
type Read = {
  inputs: { id: string; accept: string | null; multiple: boolean; labelled: boolean }[]
  ax: Ax[]
  status: Ax
  steps: { step: string; focused: string; clicks: string[]; ring: string }[]
  opened: string[]
  drag: { held: Look; resting: Look; selected: string; afterDrop: Look; prevented: boolean[]; text: boolean }
  got: { part: string; names: string[] }[]
  names: Record<string, string>
  cleared: number
}

describe('FileDrop, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-file-drop'), async (page) => {
      await page.evaluate(FIRE)
      const inputs = (await page.evaluate(`['one', 'many', 'off'].map((id) => { const i = document.querySelector('#' + id + ' input')
        return { id, accept: i.getAttribute('accept'), multiple: i.multiple, labelled: document.querySelector('#' + id + ' label').htmlFor === i.id } })`)) as Read['inputs']
      const ax = await Promise.all(['one', 'many', 'off'].map((id) => page.ax(`#${id} input`)))
      const status = await page.ax('#one [role=status]')
      // every opening of a chooser is a click on its input; the default is prevented so no OS dialog opens
      await page.evaluate(`window.__clicks = []; document.querySelectorAll('input[type=file]').forEach((i) => i.addEventListener('click', (e) => { e.preventDefault(); window.__clicks.push(i.closest('.aether-file-drop').id) })); true`)
      const steps: Read['steps'] = []
      const state = async (step: string) =>
        steps.push({
          step,
          ...((await page.evaluate(`(() => { const a = document.activeElement; const z = a.closest('.aether-file-drop')
            return { focused: z ? z.id + ' ' + a.tagName.toLowerCase() : a.id, clicks: [...window.__clicks], ring: z ? getComputedStyle(z.querySelector('label')).outlineStyle : '' } })()`)) as Omit<Read['steps'][number], 'step'>),
        })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'Enter', ' ', 'Tab', 'Tab']) {
        await page.key(k)
        await state(k)
      }
      await page.evaluate(`window.__clicks = []; true`)
      await page.clickOn('#one label')
      await page.evaluate(`window.__one.open(); true`)
      const opened = (await page.evaluate(`window.__clicks`)) as string[]
      const drag = (await page.evaluate(`(async () => {
        const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        const dt = window.__files('beam.json', 'column.json'), zone = document.getElementById('one'), text = zone.querySelector('.aether-file-drop__text')
        // into the zone, on into its words, out of the zone's own box: still over it
        window.__fire(zone, 'dragenter', dt); window.__fire(text, 'dragenter', dt); window.__fire(zone, 'dragleave', dt)
        await frames()
        const held = window.__look('one'), resting = window.__look('many')
        const probe = document.createElement('i'); probe.style.color = 'var(--aether-selected)'; document.body.append(probe)
        const selected = getComputedStyle(probe).color
        const prevented = [window.__fire(text, 'dragover', dt), window.__fire(text, 'drop', dt)]
        const plain = new DataTransfer(); plain.setData('text/plain', 'words')
        const textDrag = window.__fire(zone, 'dragover', plain)
        const many = document.getElementById('many'), off = document.getElementById('off')
        window.__fire(many, 'dragenter', dt); window.__fire(many, 'drop', dt)
        window.__fire(off, 'dragenter', dt); prevented.push(window.__fire(off, 'drop', dt))
        await frames()
        return { held, resting, selected, afterDrop: window.__look('one'), prevented, text: textDrag }
      })()`)) as Read['drag']
      // a choice through the input itself: its files set as the chooser sets them, then its change
      const cleared = (await page.evaluate(`(async () => { const i = document.querySelector('#many input'); i.files = window.__files('plan.pdf', 'section.dxf').files
        i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => requestAnimationFrame(r)); return i.files.length })()`)) as number
      const got = (await page.evaluate(`window.__got`)) as Read['got']
      const names = (await page.evaluate(`Object.fromEntries(['one', 'many', 'off'].map((id) => [id, document.querySelector('#' + id + ' [role=status]').textContent]))`)) as Record<string, string>
      return { inputs, ax, status, steps, opened, drag, got, names, cleared }
    })
  }, 90_000)

  it('is a file input named by its label, with the caller’s accept and multiple', () => {
    expect(read.inputs).toEqual([
      { id: 'one', accept: '.json,application/json', multiple: false, labelled: true },
      { id: 'many', accept: null, multiple: true, labelled: true },
      { id: 'off', accept: null, multiple: false, labelled: true },
    ])
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value])).toEqual([
      ['button', 'Open a model file'],
      ['button', 'Add drawings'],
      ['button', 'Closed'],
    ])
    expect(axProp(read.ax[2], 'disabled')).toBe(true)
  })

  it('is reached by Tab with the ring on its label, opened by Enter and Space, and a disabled one is not a tab stop', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'one input', clicks: [], ring: 'solid' },
      { step: 'Enter', focused: 'one input', clicks: ['one'], ring: 'solid' },
      { step: ' ', focused: 'one input', clicks: ['one', 'one'], ring: 'solid' },
      { step: 'Tab', focused: 'many input', clicks: ['one', 'one'], ring: 'solid' },
      { step: 'Tab', focused: 'after', clicks: ['one', 'one'], ring: '' },
    ])
  })

  it('is opened by a click on its label and by open()', () => {
    expect(read.opened).toEqual(['one', 'one'])
  })

  it('draws the edge and a wash in the selection colour while files are held over it, across its children', () => {
    const { held, resting, selected, afterDrop } = read.drag
    expect(held.over).toBe(true)
    expect(held.border).toBe(selected)
    expect(held.background).not.toBe(resting.background)
    expect(resting.over).toBe(false)
    expect(afterDrop).toEqual({ over: false, border: resting.border, background: resting.background })
  })

  it('takes a dropped file over the page, a disabled one too, and leaves a drag of text to the page', () => {
    expect(read.drag.prevented).toEqual([true, true, true])
    expect(read.drag.text).toBe(false)
  })

  it('emits a drop as a choice: the first file only unless multiple, and nothing while disabled; the input is cleared', () => {
    expect(read.got).toEqual([
      { part: 'one', names: ['beam.json'] },
      { part: 'many', names: ['beam.json', 'column.json'] },
      { part: 'many', names: ['plan.pdf', 'section.dxf'] },
    ])
    expect(read.cleared).toBe(0)
  })

  it('reads the names given in a polite live region', () => {
    expect([read.status?.role?.value, axProp(read.status, 'live')]).toEqual(['status', 'polite'])
    expect(read.names).toEqual({ one: 'beam.json', many: 'plan.pdf, section.dxf', off: '' })
  })
})
