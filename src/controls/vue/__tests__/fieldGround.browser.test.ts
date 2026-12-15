// @vitest-environment node
// The grounds a host sets apart from the surface, mounted live in a browser: --aether-field-ground paints the box of every
// field (TextField, NumberField, DateField, Select, Listbox and its sticky heading, RecordField's box, a read-only Switch's
// track) and --aether-disclosure-ground a Disclosure's card. Each is the surface by default, and each moves only what reads
// it: a Card and a Button keep the surface under both. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

/** The same column three times: with neither token set, with the fields' ground set, and with the card's ground set. */
const ENTRY = `
import { createApp, h } from 'vue'
import TextField from '${partPath('TextField.vue')}'
import NumberField from '${partPath('NumberField.vue')}'
import DateField from '${partPath('DateField.vue')}'
import Select from '${partPath('Select.vue')}'
import Listbox from '${partPath('Listbox.vue')}'
import Switch from '${partPath('Switch.vue')}'
import Disclosure from '${partPath('Disclosure.vue')}'
import Card from '${partPath('Card.vue')}'
import Button from '${partPath('Button.vue')}'
import RecordField from '${partPath('../../records/vue/RecordField.vue')}'
import { formFields } from '${partPath('../../records/core/index.ts')}'
import { PARTS, UNITS } from '${partPath('../../records/core/__tests__/toy.ts')}'
const size = formFields(PARTS, '', { ids: () => [], word: (kind) => kind }).find((f) => f.name === 'size')
const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]
const column = (id, style) => h('div', { id, style: 'display: flex; flex-direction: column; gap: 6px; width: 320px; padding: 10px; ' + style }, [
  h(TextField, { 'aria-label': 'Name', modelValue: 'x' }),
  h(NumberField, { 'aria-label': 'Span', modelValue: 2 }),
  h(DateField, { modelValue: '' }),
  h(Select, { 'aria-label': 'Analysis', modelValue: 'a', options }),
  h(Listbox, { ariaLabel: 'Section', modelValue: 'a', groups: [{ label: 'Steel', options }], rows: 3 }),
  h(Switch, { 'aria-label': 'Locked', modelValue: false, readonly: true }),
  h(RecordField, { field: size, value: 0.0125, units: UNITS }),
  h(Disclosure, { label: 'Assumptions' }, () => h('p', 'body')),
  h(Card, null, () => 'card'),
  h(Button, { label: 'Run' }),
])
createApp({
  render: () => h('div', [
    column('plain', ''),
    column('fields', '--aether-field-ground: rgb(1, 2, 3)'),
    column('card', '--aether-disclosure-ground: rgb(4, 5, 6)'),
  ]),
}).mount('#app')
`
/** What reads the fields' ground, then what reads the card's, then what reads neither. */
const FIELDS = ['.aether-textfield', '.aether-numberfield', '.aether-datefield', '.aether-select', '.aether-listbox', '.aether-listbox__heading', '.aether-switch--readonly', '.aether-record-field__box']
const CARD = ['.aether-disclosure']
const NEITHER = ['.aether-card', '.aether-button']
const ALL = [...FIELDS, ...CARD, ...NEITHER]

type Read = { grounds: Record<string, Record<string, string>>; surface: string }

describe('the fields\' and the disclosure card\'s grounds, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-record-field__box'), async (page) =>
      (await page.evaluate(`(() => {
        const grounds = Object.fromEntries(['plain', 'fields', 'card'].map((col) => [col, Object.fromEntries(${JSON.stringify(ALL)}.map((sel) => {
          const el = document.querySelector('#' + col + ' ' + sel)
          return [sel, el ? getComputedStyle(el).backgroundColor : 'missing']
        }))]))
        const p = document.createElement('i'); p.style.backgroundColor = 'var(--aether-surface)'; document.body.append(p)
        return { grounds, surface: getComputedStyle(p).backgroundColor }
      })()`)) as Read,
    )
  }, 90_000)

  it('paints every field and the card on the surface by default', () => {
    for (const sel of [...FIELDS, ...CARD]) expect(read.grounds.plain![sel], sel).toBe(read.surface)
  })

  it('paints every field box on --aether-field-ground where a holder sets it, and leaves the card, a Card and a Button on the surface', () => {
    for (const sel of FIELDS) expect(read.grounds.fields![sel], sel).toBe('rgb(1, 2, 3)')
    for (const sel of [...CARD, ...NEITHER]) expect(read.grounds.fields![sel], sel).toBe(read.grounds.plain![sel])
  })

  it("paints a Disclosure's card on --aether-disclosure-ground where a holder sets it, and leaves the fields, a Card and a Button as they were", () => {
    expect(read.grounds.card!['.aether-disclosure']).toBe('rgb(4, 5, 6)')
    for (const sel of [...FIELDS, ...NEITHER]) expect(read.grounds.card![sel], sel).toBe(read.grounds.plain![sel])
  })

  it('keeps a Card and a Button on the surface under both tokens', () => {
    for (const col of ['plain', 'fields', 'card']) for (const sel of NEITHER) expect(read.grounds[col]![sel], `${col} ${sel}`).toBe(read.surface)
  })
})
