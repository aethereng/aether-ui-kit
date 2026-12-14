// @vitest-environment node
// TextField's suffix and invalid look, mounted live in a browser: the suffix inside the box after the text, the input
// still the named control and the only tab stop, and a caller's aria-invalid drawn in the danger tone and announced with
// the error text as the field's description. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

/** A length in the app's own units and a file name with its extension, as a form draws them, and two fields without a
 *  suffix that are refused. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import TextField from '${partPath('TextField.vue')}'
const span = ref(''), file = ref('frame/2'), blurs = ref(0)
createApp({
  render: () => h('div', { style: 'width: 420px; padding: 20px; display: grid; gap: 10px' }, [
    h('button', { id: 'before' }, 'before'),
    h('label', { for: 'span' }, 'Span'),
    h(TextField, { id: 'span', class: 'span-box', 'data-name': 'span', suffix: 'mm', inputmode: 'decimal', modelValue: span.value,
      'onUpdate:modelValue': (v) => { span.value = v }, onBlur: () => { blurs.value++ } }),
    h('span', { id: 'span-value' }, span.value),
    h('span', { id: 'blurs' }, String(blurs.value)),
    h('label', { for: 'file' }, 'File name'),
    h(TextField, { id: 'file', class: 'file-box', suffix: '.json', 'aria-invalid': true, 'aria-describedby': 'file-problem', modelValue: file.value,
      'onUpdate:modelValue': (v) => { file.value = v } }),
    h('p', { id: 'file-problem' }, 'A file name cannot hold a slash'),
    h(TextField, { id: 'plain', 'aria-label': 'Plain', 'aria-invalid': 'true', modelValue: 'x' }),
    h(TextField, { id: 'notes', 'aria-label': 'Notes', multiline: true, 'aria-invalid': 'true', modelValue: 'y' }),
    h(TextField, { id: 'fine', 'aria-label': 'Fine', 'aria-invalid': 'false', modelValue: 'z' }),
  ]),
}).mount('#app')
`

type Box = { cls: string; dataName: string | null; border: string; inputBorder: string; suffix: string; suffixSize: string; suffixColour: string; inside: boolean; after: boolean }
type Read = {
  tokens: Record<string, string>
  box: Box
  border: Record<string, string>
  steps: { step: string; focused: string; span: string; blurs: string; spanBorder: string; fileBorder: string }[]
  ax: Record<string, Ax>
}

const colourOf = (expr: string) =>
  `(() => { const e = document.createElement('i'); e.style.color = ${JSON.stringify(expr)}; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`
const box = `(() => { const w = document.querySelector('.span-box'), i = w.querySelector('input') ?? w, s = w.querySelector('.aether-textfield__suffix') ?? w
  const wr = w.getBoundingClientRect(), ir = i.getBoundingClientRect(), sr = s.getBoundingClientRect(), ss = getComputedStyle(s)
  return { cls: w.className, dataName: i.getAttribute('data-name'), border: getComputedStyle(w).borderTopColor, inputBorder: getComputedStyle(i).borderTopWidth,
    suffix: s === w ? null : s.textContent, suffixSize: ss.fontSize, suffixColour: ss.color,
    inside: sr.left >= wr.left && sr.right <= wr.right && sr.top >= wr.top && sr.bottom <= wr.bottom, after: sr.left >= ir.right } })()`
const edge = (sel: string) => `getComputedStyle(document.querySelector(${JSON.stringify(sel)})).borderTopColor`

describe('TextField’s suffix and invalid look, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-textfield'), async (page) => {
      const tokens: Record<string, string> = {}
      for (const [k, v] of Object.entries({ danger: '--aether-tone-danger', line: '--aether-line-strong', focus: '--aether-ink-soft' })) tokens[k] = (await page.evaluate(colourOf(`var(${v})`))) as string
      const drawn = (await page.evaluate(box)) as Box
      const border: Record<string, string> = {}
      for (const s of ['.file-box', '#plain', '#notes', '#fine']) border[s] = (await page.evaluate(edge(s))) as string
      const steps: Read['steps'] = []
      const state = async (step: string) =>
        steps.push({
          step,
          ...((await page.evaluate(`({ focused: document.activeElement?.id ?? '', span: document.getElementById('span-value').textContent, blurs: document.getElementById('blurs').textContent,
            spanBorder: ${edge('.span-box')}, fileBorder: ${edge('.file-box')} })`)) as Omit<Read['steps'][number], 'step'>),
        })
      await page.evaluate(`document.getElementById('before').focus()`)
      await page.key('Tab')
      await state('Tab')
      await page.evaluate(`document.execCommand('insertText', false, '12')`)
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => r(true)))`)
      await state('type 12')
      await page.key('Tab')
      await state('Tab')
      const ax: Record<string, Ax> = {}
      for (const id of ['span', 'file', 'plain', 'notes', 'fine']) ax[id] = await page.ax(`#${id}`)
      return { tokens, box: drawn, border, steps, ax }
    })
  }, 90_000)

  it('draws the suffix inside the box after the text, in NumberField’s suffix look, the box carrying the caller’s class, the input its data', () => {
    expect(read.box.cls.split(' ')).toEqual(expect.arrayContaining(['span-box', 'aether-textfield', 'aether-textfield--suffix']))
    expect(read.box.dataName).toBe('span')
    expect(read.box.suffix).toBe('mm')
    expect(read.box.inside, 'the suffix is inside the box').toBe(true)
    expect(read.box.after, 'the suffix is after the text').toBe(true)
    expect([read.box.suffixSize, read.box.suffixColour]).toEqual(['12px', read.tokens.focus])
    expect(read.box.border).toBe(read.tokens.line)
    expect(read.box.inputBorder, 'the input inside the box has no edge of its own').toBe('0px')
  })

  it('keeps the input the named control and the one tab stop; typing reaches the model and a caller’s blur reaches the input', () => {
    expect([read.ax.span?.role?.value, read.ax.span?.name?.value]).toEqual(['textbox', 'Span'])
    expect(read.steps).toEqual([
      { step: 'Tab', focused: 'span', span: '', blurs: '0', spanBorder: read.tokens.focus, fileBorder: read.tokens.danger },
      { step: 'type 12', focused: 'span', span: '12', blurs: '0', spanBorder: read.tokens.focus, fileBorder: read.tokens.danger },
      { step: 'Tab', focused: 'file', span: '12', blurs: '1', spanBorder: read.tokens.line, fileBorder: read.tokens.danger },
    ])
  })

  it('announces a caller’s aria-invalid and reads the error text as the description', () => {
    expect([read.ax.file?.name?.value, axProp(read.ax.file, 'invalid')]).toEqual(['File name', 'true'])
    expect((read.ax.file as { description?: { value: string } }).description?.value).toBe('A file name cannot hold a slash')
    expect(axProp(read.ax.span, 'invalid')).toBe('false')
    expect(axProp(read.ax.fine, 'invalid')).toBe('false')
  })

  it('draws an invalid field’s edge in the danger tone with a suffix, without one and multiline, and a valid one’s in the line', () => {
    expect(read.border).toEqual({ '.file-box': read.tokens.danger, '#plain': read.tokens.danger, '#notes': read.tokens.danger, '#fine': read.tokens.line })
    expect(read.tokens.danger).not.toBe(read.tokens.line)
  })
})
