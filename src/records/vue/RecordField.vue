<script setup lang="ts">
// One field of a record, in the control its view takes (records/core's formFields): a number with its unit; three numbers
// x, y, z; a set of switches over an object of flags or a list of names, with the values offered above them; a list of
// objects as a table; a line of what the value holds (`summary`), with its text to edit; a choice, a
// flag, a list of references, a free text; JSON text for the rest. A field whose control is the app's own (`app`) draws
// nothing: the app's form draws its control in its place.
//
// A value is given to the record when the field is left or Enter is pressed (`commit`), and only when it differs from what
// the record holds, so leaving a field unchanged changes nothing. A number is typed in the unit shown and given as the
// record's units store it (Units). What cannot be read as the field's value is answered beside it (`invalid`) and nothing
// is given. A choice of another record offers a link that opens the record chosen (`open`). A field declared read only is
// shown in the kit's read-only look: each control takes `readonly`, so its value stays at full ink and can be focused and
// selected; it takes no edit, gives nothing and answers nothing, and the buttons that would change it (a preset, adding or
// removing a row) are not drawn, nor is its label's mark "optional", which tells only one who fills the field that it may
// be left blank. A summary's text opens to be read. `flush` gives what is typed and not yet given: a form's
// Enter, and its button for a draft, call it on every field. Escape puts back a value typed and not given, and uses the key
// (`restored`); with nothing typed the key goes on to whatever holds the form. A refusal is announced when it appears, and
// its control is marked and described by it.
//
// A `placeholder` is a value shown greyed in a number, a free text, or each box of three numbers, where the box holds no
// text. A number shows as a held one does, in the unit and the digits of the field. It is read only: it is gone as soon as
// anything is typed, is never given to the record, and every other control ignores it.
import { computed, ref, useId, watch } from 'vue'
import TextField from '../../controls/vue/TextField.vue'
import Select from '../../controls/vue/Select.vue'
import Switch from '../../controls/vue/Switch.vue'
import Disclosure from '../../controls/vue/Disclosure.vue'
import Button from '../../controls/vue/Button.vue'
import Callout from '../../controls/vue/Callout.vue'
import { holdsTyped as numberHoldsTyped, numberCommit, readNumber } from '../../controls/core/numberCommit'
import type { Json } from '../../verbs'
import { STORED, numberText, placeholderOf, shapeLine, type FieldView, type Units } from '../core'

const props = withDefaults(defineProps<{ field: FieldView; value: Json | undefined; units?: Units; issue?: string; placeholder?: Json }>(), {
  units: () => STORED,
  issue: undefined,
  placeholder: undefined,
})
const emit = defineEmits<{ commit: [value: Json]; invalid: [words: string]; open: [id: string]; restored: [] }>()

const f = computed(() => props.field)
const uid = useId()
const AXES = ['x', 'y', 'z'] as const
const locked = computed(() => f.value.readonly === true)

/** The unit's words for a quantity, where its numbers show in a unit. */
const unitOf = (quantity: string | undefined): string | undefined => (quantity === undefined ? undefined : props.units.label(quantity))
const unit = computed(() => unitOf(f.value.quantity))

/** A stored number as the field shows it, in its unit. */
const shown = (n: unknown, quantity = f.value.quantity): string =>
  typeof n !== 'number' ? (n === undefined || n === null ? '' : String(n)) : numberText(quantity === undefined ? n : props.units.shown(n, quantity))

/** A typed number as the record stores it, or the text when it is not a number, or null when it is blank. */
function read(text: string, quantity = f.value.quantity): number | string | null {
  const n = readNumber(text)
  if (n === undefined) return text
  if (n === null) return null
  return quantity === undefined ? n : props.units.stored(n, quantity)
}

const same = (a: Json | undefined, b: Json | undefined): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

// The text of each typed control, as the record holds it until the person types; a refused value stays as typed.
const text = ref('')
const parts = ref<string[]>(['', '', ''])
const rows = ref<Record<string, string | string[]>[]>([])

/** The three fields of a stored vector, as they show it. */
const shownParts = (v: Json | undefined): string[] => AXES.map((_, i) => (Array.isArray(v) ? shown(v[i]) : ''))

/** A row of a table, as its cells show it. */
const rowText = (entry: Json | undefined): Record<string, string | string[]> => {
  const e = (entry ?? {}) as Record<string, Json>
  return Object.fromEntries((f.value.columns ?? []).map((c) => [c.key, Array.isArray(e[c.key]) ? (e[c.key] as Json[]).map((x) => shown(x, c.quantity)) : shown(e[c.key], c.quantity)]))
}

/** The stored rows of a table. */
const storedRows = (): Json[] => (Array.isArray(props.value) ? props.value : [])

/**
 * One number of a vector or a table: the stored number where its text is still the text shown for it, else the typed text
 * read back. A number shows at twelve digits, so reading the shown text back would rewrite a stored 0.30000000000000004.
 */
function partValue(text: string, stored: Json | undefined, quantity = f.value.quantity): number | string | null {
  return typeof stored === 'number' && text === shown(stored, quantity) ? stored : read(text, quantity)
}

const textOf = (v: Json | undefined): string => (typeof v === 'string' ? v : '')

/** What the field's controls show greyed where they hold no text: one line for a number or a free text, one per box of a vector. */
const greyed = computed(() => placeholderOf(f.value, props.placeholder, props.units))
const greyedLine = computed(() => (typeof greyed.value === 'string' ? greyed.value : undefined))
const greyedAxis = (i: number): string | undefined => (Array.isArray(greyed.value) && (parts.value[i] ?? '') === '' ? greyed.value[i] : undefined)

function fill(): void {
  const v = props.value
  const kind = f.value.kind
  if (kind === 'number') text.value = shown(v)
  else if (kind === 'json' || kind === 'summary') text.value = v === undefined || v === null ? '' : JSON.stringify(v)
  else if (kind === 'text') text.value = textOf(v)
  else if (kind === 'vector') parts.value = shownParts(v)
  else if (kind === 'rows') rows.value = storedRows().map(rowText)
}
watch(() => [props.value, props.field.quantity, props.units], fill, { immediate: true })

/** A field declared read only gives nothing and answers nothing, also where its text was set by a script and not typed. */
function give(value: Json): void {
  if (locked.value || same(value, props.value)) return
  emit('commit', value)
}
function refuse(words: string): void {
  if (!locked.value) emit('invalid', words)
}

/** The number box as the commit rule reads it (controls/core/numberCommit), with the record's own reading of a typed number. */
const numberBox = () => ({ text: text.value, shown: shown(props.value), held: props.value })
const readStored = (t: string): number | null | undefined => {
  const v = read(t)
  return typeof v === 'string' ? undefined : v
}

function commitNumber(): void {
  const c = numberCommit(numberBox(), readStored)
  if (c.kind === 'refuse') return refuse((f.value.shape && shapeLine(f.value.shape, text.value)) || 'Write a number, such as 1')
  if (c.kind === 'give') give(c.value)
}

function commitText(): void {
  const t = text.value.trim()
  if (t === textOf(props.value)) return
  give(t === '' ? null : t)
}

function commitVector(): void {
  if (parts.value.join('|') === shownParts(props.value).join('|')) return
  if (parts.value.every((p) => p.trim() === '')) return give(null)
  const stored = Array.isArray(props.value) ? props.value : []
  const values = parts.value.map((p, i) => partValue(p, stored[i]))
  if (values.some((v) => typeof v !== 'number')) return refuse('Give x, y and z, each a number')
  give(values as number[])
}

/** Focus leaving the group of three numbers gives the vector; moving between them gives nothing. */
function leaveVector(e: FocusEvent): void {
  const group = e.currentTarget as HTMLElement
  if (e.relatedTarget instanceof Node && group.contains(e.relatedTarget)) return
  commitVector()
}

function commitJson(): void {
  const t = text.value.trim()
  const before = props.value === undefined || props.value === null ? '' : JSON.stringify(props.value)
  if (t === before) return
  if (t === '') return give(null)
  if (t === 'null' && (f.value.nullable || f.value.clears)) return give(null)
  const line = f.value.shape === undefined ? undefined : shapeLine(f.value.shape, t)
  if (line !== undefined) return refuse(line)
  try {
    give(JSON.parse(t) as Json)
  } catch {
    refuse('Write it as JSON')
  }
}

/** The switches that are on: the flags an object holds as true, or the names a list holds. */
const flags = computed<Record<string, boolean>>(() => {
  const v = props.value
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, boolean>) : {}
})
const named = computed<string[]>(() => (Array.isArray(props.value) ? props.value.map(String) : []))
const isOn = (option: string): boolean => (f.value.holds === 'flags' ? flags.value[option] === true : named.value.includes(option))
/** A switch turned: the value holds the switches then on, in the order offered; none on is null. */
function setSwitch(option: string, on: boolean): void {
  const kept = f.value.options.map((o) => o.value).filter((o) => (o === option ? on : isOn(o)))
  if (kept.length === 0) return give(null)
  give(f.value.holds === 'flags' ? Object.fromEntries(kept.map((o) => [o, true])) : kept)
}

// The entries of a list of references as chosen, kept here until the list is whole: a pair's second is chosen after its first.
const entries = ref<string[]>([])
watch(named, (n) => (entries.value = [...n]), { immediate: true })
const slots = computed(() => f.value.fixed ?? entries.value.filter((e) => e !== '').length + 1)
function setRef(i: number, id: string): void {
  const next = [...entries.value]
  while (next.length < i) next.push('')
  next[i] = id
  entries.value = next
  const kept = next.filter((e) => e !== '')
  if (f.value.fixed !== undefined && kept.length < f.value.fixed) return
  give(kept)
}

function setChoice(v: string): void {
  give(v === '' ? null : v)
}

function setFlag(on: boolean): void {
  give(on ? true : f.value.clears ? null : false)
}

/**
 * The table's rows as the record takes them; a cell that is not a number is refused beside the table. `sources` holds the
 * stored entry each row was filled from: a row whose cells all show it gives it unchanged, and a cell left as shown keeps
 * its stored number.
 */
function rowsValue(list = rows.value, sources: (Json | undefined)[] = storedRows()): Json | string {
  const out: Json[] = []
  for (const [i, row] of list.entries()) {
    const source = sources[i]
    const held = source !== null && typeof source === 'object' && !Array.isArray(source) ? (source as Record<string, Json>) : undefined
    if (held !== undefined && JSON.stringify(rowText(held)) === JSON.stringify(row)) {
      out.push(JSON.parse(JSON.stringify(held)) as Json)
      continue
    }
    const entry: Record<string, Json> = held === undefined ? {} : (JSON.parse(JSON.stringify(held)) as Record<string, Json>)
    for (const c of f.value.columns ?? []) {
      const cell = row[c.key]
      const was = held?.[c.key]
      if (c.options !== undefined) {
        if (typeof cell === 'string' && cell !== '') entry[c.key] = cell
        else delete entry[c.key]
        continue
      }
      if (Array.isArray(cell)) {
        const v = cell.map((p, k) => partValue(p, Array.isArray(was) ? was[k] : undefined, c.quantity))
        if (v.some((x) => typeof x !== 'number')) return `${c.label}: give x, y and z, each a number`
        entry[c.key] = v as number[]
        continue
      }
      const v = partValue(cell ?? '', was, c.quantity)
      if (typeof v === 'string') return `${c.label}: write a number, such as 1`
      if (v !== null) entry[c.key] = v
      else delete entry[c.key]
    }
    out.push(entry)
  }
  return out
}
function commitRows(list = rows.value, sources: (Json | undefined)[] = storedRows()): void {
  const v = rowsValue(list, sources)
  if (typeof v === 'string') return refuse(v)
  give(v)
}
function addRow(): void {
  const stored = storedRows()
  const last = rows.value[rows.value.length - 1]
  const blank = Object.fromEntries((f.value.columns ?? []).map((c) => [c.key, c.vector ? ['0', '0', '0'] : c.options !== undefined ? (c.options[0]?.value ?? '') : '0']))
  // A copy of the last row copies its stored numbers. The row is reactive, which structuredClone refuses, so it is copied as JSON.
  const copy = last === undefined ? blank : (JSON.parse(JSON.stringify(last)) as Record<string, string | string[]>)
  commitRows([...rows.value, copy], [...stored, last === undefined ? undefined : stored[rows.value.length - 1]])
}
function removeRow(i: number): void {
  commitRows(
    rows.value.filter((_, j) => j !== i),
    storedRows().filter((_, j) => j !== i),
  )
}
const cellText = (i: number, key: string): string => String(rows.value[i]?.[key] ?? '')
const cellPart = (i: number, key: string, p: number): string => {
  const cell = rows.value[i]?.[key]
  return Array.isArray(cell) ? (cell[p] ?? '') : ''
}
function setCell(i: number, key: string, value: string, p?: number): void {
  const row = rows.value[i]
  if (row === undefined) return
  if (p === undefined) row[key] = value
  else {
    const cell = Array.isArray(row[key]) ? [...(row[key] as string[])] : ['', '', '']
    cell[p] = value
    row[key] = cell
  }
}
function leaveRow(e: FocusEvent): void {
  const row = e.currentTarget as HTMLElement
  if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget)) return
  commitRows()
}

/** What a summary shows: the count of entries a list holds, None for no value, or the value as JSON. */
const summaryLine = computed(() => {
  const v = props.value
  if (Array.isArray(v)) return `${v.length} ${v.length === 1 ? 'entry' : 'entries'}`
  return v === null || v === undefined ? 'None' : JSON.stringify(v)
})
const summaryOpen = ref(false)
/** The words of a summary's text: its numbers are as the record stores them, in the stored unit where the app names one.
 *  A field declared read only shows its text, to be read and copied. */
const editWords = computed(() => {
  const stored = f.value.quantity === undefined ? undefined : props.units.storedLabel?.(f.value.quantity)
  const words = locked.value ? 'Show as text' : 'Edit as text'
  return stored ? `${words}, in ${stored}` : words
})

/** Whether a control holds text other than the record's value. */
function holdsTyped(): boolean {
  const k = f.value.kind
  if (k === 'number') return numberHoldsTyped(numberBox())
  if (k === 'text') return text.value !== textOf(props.value)
  if (k === 'json' || k === 'summary') return text.value !== (props.value === undefined || props.value === null ? '' : JSON.stringify(props.value))
  if (k === 'vector') return parts.value.join('|') !== shownParts(props.value).join('|')
  if (k === 'rows') return JSON.stringify(rows.value) !== JSON.stringify(storedRows().map(rowText))
  return false
}

/** Escape in a control holding typed text puts the record's value back and uses the key. An input method composing keeps its Escape. */
function restore(event: KeyboardEvent): void {
  if (event.isComposing || !holdsTyped()) return
  event.preventDefault()
  fill()
  emit('restored')
}

/** Gives what is typed and not yet given. */
function flush(): void {
  const k = f.value.kind
  if (k === 'number') commitNumber()
  else if (k === 'text') commitText()
  else if (k === 'vector') commitVector()
  else if (k === 'json' || k === 'summary') commitJson()
  else if (k === 'rows') commitRows()
}
defineExpose({ flush })

/** The kinds drawn as a group of controls, named by the span of their label; the label of any other kind is for its one control. */
const grouped = computed(() => ['vector', 'switches', 'rows', 'refList'].includes(f.value.kind))
const id = computed(() => `${uid}-${f.value.name}`)
/** The refusal's place beside the field, for the control it describes. */
const described = computed(() => (props.issue ? { 'aria-describedby': `${id.value}-refusal` } : {}))
/** What a control of one value carries while its value is refused. */
const refused = computed(() => (props.issue ? { 'aria-invalid': 'true' as const, ...described.value } : {}))
</script>

<template>
  <!-- Escape reaches this box from the controls inside it, and the box takes no focus of its own. -->
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
  <div v-if="field.kind !== 'app'" class="aether-record-field" :class="`aether-record-field--${field.kind}`" :data-field-row="field.name" @keydown.escape="restore">
    <template v-if="field.kind === 'flag'">
      <label class="aether-record-field__flag">
        <Switch :model-value="value === true" :readonly="locked" :name="field.name" :data-field="field.name" v-bind="refused" @update:model-value="setFlag" />
        <span class="aether-record-field__label">{{ field.label }}</span>
      </label>
    </template>
    <template v-else>
      <label v-if="!grouped" class="aether-record-field__label" :for="id">
        {{ field.label }}{{ ' ' }}<em v-if="!field.required && !locked" class="aether-record-field__opt">optional</em>
      </label>
      <span v-else :id="`${id}-label`" class="aether-record-field__label">
        {{ field.label }}<span v-if="field.kind === 'vector' && unit" class="aether-record-field__label-unit" data-unit>, {{ unit }}</span
        >{{ ' ' }}<em v-if="!field.required && !locked" class="aether-record-field__opt">optional</em>
      </span>

      <div v-if="field.kind === 'number'" class="aether-record-field__box" :class="{ 'aether-record-field__box--readonly': locked }">
        <TextField
          :id="id"
          v-model="text"
          :readonly="locked"
          :name="field.name"
          :data-field="field.name"
          v-bind="refused"
          :placeholder="text === '' ? greyedLine : undefined"
          inputmode="decimal"
          autocomplete="off"
          @change="commitNumber"
          @keydown.enter="commitNumber"
        />
        <span v-if="unit" class="aether-record-field__unit">{{ unit }}</span>
      </div>

      <template v-else-if="field.kind === 'choice'">
        <Select
          :id="id"
          :model-value="typeof value === 'string' ? value : ''"
          :options="[{ value: '', label: field.blank }, ...field.options]"
          :groups="field.groups ? [...field.groups] : undefined"
          :readonly="locked"
          :name="field.name"
          :data-field="field.name"
          v-bind="refused"
          @update:model-value="setChoice"
        />
        <button
          v-if="field.ref !== undefined && typeof value === 'string' && field.options.some((o) => o.value === value)"
          type="button"
          class="aether-record-field__open"
          :data-open-ref="value"
          @click="emit('open', value)"
        >
          Open {{ field.refWord ?? field.label.toLowerCase() }} {{ value }}
        </button>
      </template>

      <div v-else-if="field.kind === 'vector'" class="aether-record-field__vector" role="group" :aria-labelledby="`${id}-label`" v-bind="described" @focusout="leaveVector">
        <span v-for="(axis, i) in AXES" :key="axis" class="aether-record-field__box aether-record-field__axis" :class="{ 'aether-record-field__box--readonly': locked }">
          <span class="aether-record-field__axis-name" aria-hidden="true">{{ axis }}</span>
          <TextField
            :model-value="parts[i] ?? ''"
            :readonly="locked"
            :name="`${field.name}.${axis}`"
            :data-field="field.name"
            :data-axis="axis"
            :aria-label="`${field.label} ${axis}`"
            :aria-invalid="issue ? 'true' : undefined"
            :placeholder="greyedAxis(i)"
            inputmode="decimal"
            autocomplete="off"
            @update:model-value="parts[i] = $event"
            @keydown.enter="commitVector"
          />
        </span>
      </div>

      <div v-else-if="field.kind === 'switches'" class="aether-record-field__switches" role="group" :aria-labelledby="`${id}-label`" v-bind="described">
        <div v-if="field.presets?.length && !locked" class="aether-record-field__presets">
          <Button v-for="p in field.presets" :key="p.label" :label="p.label" :data-preset="p.label" @click="give(p.value)" />
        </div>
        <label v-for="o in field.options" :key="o.value" class="aether-record-field__switch">
          <Switch
            :model-value="isOn(o.value)"
            :readonly="locked"
            :name="field.name"
            :data-field="field.name"
            :data-option="o.value"
            :aria-label="`${field.label} ${o.label}`"
            @update:model-value="setSwitch(o.value, $event)"
          />
          <span>{{ o.label }}</span>
        </label>
      </div>

      <div v-else-if="field.kind === 'refList'" class="aether-record-field__refs" role="group" :aria-labelledby="`${id}-label`" v-bind="described">
        <Select
          v-for="i in slots"
          :key="i"
          :model-value="entries[i - 1] ?? ''"
          :options="[{ value: '', label: field.blank }, ...field.options]"
          :readonly="locked"
          :name="field.name"
          :data-field="field.name"
          :aria-label="`${field.label} ${i}`"
          @update:model-value="setRef(i - 1, $event)"
        />
      </div>

      <div v-else-if="field.kind === 'rows'" class="aether-record-field__rows" role="group" :aria-labelledby="`${id}-label`" :data-field="field.name" v-bind="described">
        <table class="aether-record-field__table">
          <thead>
            <tr>
              <th>#</th>
              <th v-for="c in field.columns" :key="c.key" scope="col">
                {{ c.label }}<span v-if="unitOf(c.quantity)" class="aether-record-field__head-unit"> ({{ unitOf(c.quantity) }})</span>
              </th>
              <th v-if="!locked"><span class="aether-record-field__hidden">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(_, i) in rows" :key="i" :data-row="i" @focusout="leaveRow">
              <td class="aether-record-field__n">{{ i + 1 }}</td>
              <td v-for="c in field.columns" :key="c.key">
                <Select
                  v-if="c.options"
                  :model-value="cellText(i, c.key)"
                  :options="c.options"
                  :readonly="locked"
                  :aria-label="`${c.label}, row ${i + 1}`"
                  @update:model-value="(setCell(i, c.key, $event), commitRows())"
                />
                <span v-else-if="c.vector" class="aether-record-field__cellvec">
                  <TextField
                    v-for="(axis, p) in AXES"
                    :key="axis"
                    :model-value="cellPart(i, c.key, p)"
                    :readonly="locked"
                    :aria-label="`${c.label} ${axis}, row ${i + 1}`"
                    :placeholder="axis"
                    inputmode="decimal"
                    autocomplete="off"
                    @update:model-value="setCell(i, c.key, $event, p)"
                    @keydown.enter="commitRows()"
                  />
                </span>
                <TextField
                  v-else
                  :model-value="cellText(i, c.key)"
                  :readonly="locked"
                  :aria-label="`${c.label}, row ${i + 1}`"
                  inputmode="decimal"
                  autocomplete="off"
                  @update:model-value="setCell(i, c.key, $event)"
                  @keydown.enter="commitRows()"
                />
              </td>
              <td v-if="!locked">
                <Button :label="`Remove row ${i + 1}`" class="aether-record-field__remove" @click="removeRow(i)" />
              </td>
            </tr>
          </tbody>
        </table>
        <Button v-if="!locked" :label="`Add a row to ${field.label.toLowerCase()}`" class="aether-record-field__add" @click="addRow" />
      </div>

      <div v-else-if="field.kind === 'summary'" class="aether-record-field__summary">
        <span class="aether-record-field__summary-line" :data-summary="field.name">{{ summaryLine }}</span>
        <Disclosure v-model:open="summaryOpen" :label="editWords" class="aether-record-field__summary-edit">
          <TextField :id="id" v-model="text" multiline :rows="3" :readonly="locked" :name="field.name" :data-field="field.name" v-bind="refused" autocomplete="off" @change="commitJson" />
        </Disclosure>
      </div>

      <TextField
        v-else-if="field.kind === 'text'"
        :id="id"
        v-model="text"
        :readonly="locked"
        :name="field.name"
        :data-field="field.name"
        v-bind="refused"
        :placeholder="text === '' ? greyedLine : undefined"
        autocomplete="off"
        @change="commitText"
        @keydown.enter="commitText"
      />

      <TextField
        v-else
        :id="id"
        v-model="text"
        :readonly="locked"
        :name="field.name"
        :data-field="field.name"
        v-bind="refused"
        autocomplete="off"
        @change="commitJson"
        @keydown.enter="commitJson"
      />
    </template>
    <Callout v-if="issue" :id="`${id}-refusal`" tone="danger" live class="aether-record-field__refusal">{{ issue }}</Callout>
  </div>
</template>

<style scoped>
.aether-record-field {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.aether-record-field--rows,
.aether-record-field--summary,
.aether-record-field--json {
  grid-column: 1 / -1;
}
.aether-record-field__label {
  font-size: 13px;
  font-weight: 500;
  color: var(--aether-ink-soft);
}
.aether-record-field__label-unit {
  font-weight: 400;
  color: var(--aether-faint);
}
.aether-record-field__opt {
  margin-left: 6px;
  font-style: normal;
  font-weight: 400;
  color: var(--aether-faint);
}
.aether-record-field__flag {
  display: flex;
  align-items: center;
  gap: 8px;
  /* a flag beside a field stands as tall as it */
  min-height: var(--aether-field-height);
  font-size: 13.5px;
}
.aether-record-field__box {
  display: flex;
  align-items: center;
  min-width: 0;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-field-radius);
  background: var(--aether-field-ground);
}
/* As NumberField's and DateField's boxes show focus. */
.aether-record-field__box:focus-within {
  border-color: var(--aether-ink-soft);
}
/* A field declared read only: the box draws the edge a read-only TextField draws, since the input inside it has none.
   Focus still draws its edge (the rule above). */
.aether-record-field__box--readonly {
  border-color: var(--aether-field-readonly-edge);
}
.aether-record-field__box :deep(.aether-textfield) {
  border: 0;
  outline: none;
  min-width: 0;
  flex: 1 1 auto;
  /* the kit's field height (ui-kit.css), less the border the box draws round it */
  min-height: calc(var(--aether-field-height) - 2px);
  background: transparent;
  font-variant-numeric: tabular-nums;
}
.aether-record-field__unit {
  flex: none;
  padding: 0 10px 0 4px;
  font-size: 12.5px;
  color: var(--aether-faint);
  white-space: nowrap;
}
.aether-record-field__vector {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.aether-record-field__axis-name {
  flex: none;
  padding-left: 8px;
  font-size: 12px;
  color: var(--aether-faint);
}
.aether-record-field__switches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.aether-record-field__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex-basis: 100%;
}
.aether-record-field__switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  font-size: 13.5px;
}
/* The link to the record chosen: a native button drawn as a link, since the kit has no link control. */
.aether-record-field__open {
  justify-self: start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--aether-cool);
  font: inherit;
  font-size: 13px;
  text-decoration: underline;
  cursor: pointer;
}
.aether-record-field__refs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr));
  gap: 6px;
}
.aether-record-field__rows {
  display: grid;
  gap: 8px;
  overflow-x: auto;
}
.aether-record-field__table {
  border-collapse: collapse;
  font-size: 13px;
}
.aether-record-field__table th {
  padding: 4px 6px;
  text-align: left;
  font-weight: 500;
  color: var(--aether-ink-soft);
  white-space: nowrap;
}
.aether-record-field__table td {
  padding: 2px 4px;
  vertical-align: middle;
}
.aether-record-field__table :deep(.aether-textfield) {
  min-width: 64px;
  font-variant-numeric: tabular-nums;
}
.aether-record-field__cellvec {
  display: grid;
  grid-template-columns: repeat(3, minmax(56px, 1fr));
  gap: 4px;
}
.aether-record-field__n {
  color: var(--aether-faint);
  font-variant-numeric: tabular-nums;
}
.aether-record-field__head-unit {
  font-weight: 400;
  color: var(--aether-faint);
}
.aether-record-field__hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.aether-record-field__add {
  justify-self: start;
}
.aether-record-field__summary {
  display: grid;
  gap: 6px;
}
.aether-record-field__summary-line {
  font-variant-numeric: tabular-nums;
}
.aether-record-field__refusal {
  margin: 0;
  font-size: 13px;
}
.aether-record-field :deep(.aether-button),
.aether-record-field :deep(.aether-select) {
  min-height: var(--aether-field-height);
}
</style>
