<script setup lang="ts">
// The records of one kind as a table, for changing many at once: a row per record, a column per field (records/core's
// tableColumns), numbers in the app's units. A cell's value is given when the cell is left or Enter is pressed, as a
// field's is, and Escape puts the cell back as the record holds it. The app's `run` takes the values, one per row, and the
// column they were given in, which names the axis where the cell is one number of a vector; it answers null where it took
// them all, or the row and the words of its refusal, which are shown beside the cell in a refusal chip: a Badge edged in
// the danger tone, read out as an alert.
//
// Rows ticked in the first column are changed together (each tick a Checkbox; the head's is partly on while some of the rows
// shown are ticked, and a press on it then ticks them all): a cell changed in a ticked row gives its value to every ticked
// row, and several lines pasted into a cell go one to a row, from that row down. A change goes to every row or to none, as
// records/core's cellChange and pasteRows state it. The search (`query`) narrows the rows shown, and a field declared read
// only is shown in the kit's read-only look (each control's `readonly`), focusable and at full ink, and takes no change:
// Enter in it gives nothing, also in a ticked row, and lines pasted into it are refused beside it.
//
// What stays the app's: the head (which kind is shown, the counts), the table's place on screen, and what a change calls.
// `ticked` is a model the app may hold, for its counts and for anything it does with the rows ticked.
//
// A table that takes no change (`editable` false, or no `run` to take it) shows rows only, as a table of results is read:
// every cell is its text, a number set right in figures, and there is no tick column unless `ticks` asks for one. The Id
// column (its head the app's `idHead`) stays fixed while the rest scroll sideways. An id is a button that opens its record
// where the app listens for `open`, and the row's name in plain text where it does not. Heads wrap at their words within
// their column; `wrapHeads` false holds each to one line, cut past TEXT_CEILING with its words in a tooltip. Words a number column's
// record holds (records/core's holdsWords: a dash, "varies", a note) are its cell's text: set right with the figures, in
// the table's own face and the soft ink; in a table that takes changes, its field holds them until a number is typed.
//
// Of a table of many rows only those in sight and a screenful each side are drawn, the rest being a gap of their height, so that a
// thousand rows open and scroll as ten do. A cell scrolled out of the drawn rows is left first, which gives what is typed in it.
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import Badge from '../../controls/vue/Badge.vue'
import Checkbox from '../../controls/vue/Checkbox.vue'
import Select from '../../controls/vue/Select.vue'
import Switch from '../../controls/vue/Switch.vue'
import TextField from '../../controls/vue/TextField.vue'
import Tooltip from '../../controls/vue/Tooltip.vue'
import { heldTips } from './heldTips'
import { headTip } from './tableHeads'
import {
  ARROW,
  PAD,
  STORED,
  TEXT_CEILING,
  cellChange,
  cellText,
  cellValue,
  choiceLabels,
  columnWidths,
  holdsWords,
  isCut,
  matches,
  measurer,
  ownUnit,
  pasteRows,
  tableColumns,
  takesField,
  type CellRefusal,
  type Fields,
  type KindDecl,
  type Row,
  type RowValue,
  type TableColumn,
  type Units,
} from '../core'

const props = withDefaults(
  defineProps<{
    kind: KindDecl
    /** Every record of the kind, those the search hides among them. */
    rows: readonly Row[]
    /** Takes the values a change gives a field, one per row: null where every one is taken, else the refusal. With none the
     *  table takes no change. `column` is the column the change was made in: for one number of a vector its `axis`, and
     *  its `label` names the field and the axis, so the app's words can name what changed. */
    run?: (field: string, values: readonly RowValue[], column: TableColumn) => CellRefusal | null
    units?: Units
    /**
     * The values a choice column offers: the ids of the kind a reference names, or the column's own values. Given a row, those
     * its cell offers, where a record's own value limits them; with none, every value of the column, which its width reads.
     */
    optionsOf?: (column: TableColumn, row?: Row) => readonly string[]
    /** Cells take changes, where there is a `run` to take them. False shows every cell as its text. */
    editable?: boolean
    /** The tick column. By default a table that takes changes has one and a table that shows rows only has none. */
    ticks?: boolean
    /** The row open in the app, marked and brought into sight. */
    openId?: string | null
    query?: string
    /** What the table says where it shows no row. */
    empty?: string
    /** Free-text columns are edited in their cells; false shows them as text. */
    textEdited?: boolean
    /** The head of the column of ids. */
    idHead?: string
    /** Heads wrap at their words within their column. False holds each to one line, its column as wide as the head up to
     *  TEXT_CEILING, past which the head is cut and its words are its tooltip. */
    wrapHeads?: boolean
    /** Declared so the table can tell whether the app listens for `open` (`@open`): each id is then a button, else text. */
    onOpen?: (id: string) => void
  }>(),
  {
    run: undefined,
    units: () => STORED,
    optionsOf: (column: TableColumn) => column.values ?? [],
    editable: true,
    ticks: undefined,
    openId: null,
    query: '',
    empty: undefined,
    textEdited: true,
    idHead: 'Id',
    wrapHeads: true,
    onOpen: undefined,
  },
)
/** The cells take changes: the app asks for it and gives the `run` that takes them. */
const edits = computed(() => props.editable && props.run !== undefined)
/** The tick column is drawn. */
const ticking = computed(() => props.ticks ?? edits.value)
const emit = defineEmits<{ open: [id: string] }>()
/** A press on an id opens its record: the app listens for `open`. Else an id is its row's name, in plain text. */
const opens = computed(() => props.onOpen !== undefined)
/** The rows ticked, by id, shown or hidden by the search. Cleared when the table shows another kind. */
const ticked = defineModel<ReadonlySet<string>>('ticked', { default: () => new Set<string>() })

const columns = computed(() => tableColumns(props.kind))
/** The rows shown: those the search finds. */
const shownRows = computed(() => props.rows.filter((r) => matches(props.kind, r, columns.value, props.query, props.units)))
const shown = computed(() => new Set(shownRows.value.map((r) => r.id)))

/** From this many rows on, only those in sight and a screenful each side are drawn. */
const MANY_ROWS = 100
/** The drawn rows move by this many, so that a small scroll draws nothing. */
const STEP = 8
/** What a screen is taken to hold, in px, until the table is measured. */
const SCREEN = 800
const body = ref<HTMLElement | null>(null)
const seen = ref({ top: 0, height: 0, row: 40 })
const manyRows = computed(() => shownRows.value.length >= MANY_ROWS)
function drawnAt(top: number): { from: number; to: number } {
  const n = shownRows.value.length
  if (!manyRows.value) return { from: 0, to: n }
  const screen = Math.ceil((seen.value.height || SCREEN) / seen.value.row)
  const first = Math.min(Math.floor(top / seen.value.row / STEP) * STEP, Math.max(0, n - screen))
  return { from: Math.max(0, first - screen), to: Math.min(n, first + 2 * screen) }
}
const drawn = computed(() => drawnAt(seen.value.top))
const drawnRows = computed(() => shownRows.value.slice(drawn.value.from, drawn.value.to))
const gap = (rows: number) => ({ height: `${rows * seen.value.row}px` })
function sizeUp(): void {
  const el = body.value
  if (el === null) return
  const rows = [...el.querySelectorAll('[data-table-row]')]
  const row = rows.reduce((sum, r) => sum + r.getBoundingClientRect().height, 0) / (rows.length || 1)
  seen.value = { top: el.scrollTop, height: el.clientHeight, row: row || seen.value.row }
}
function scrolled(): void {
  const el = body.value
  if (el === null || !manyRows.value) return
  const left = drawnAt(el.scrollTop)
  const held = el.querySelector<HTMLElement>('[data-table-row] :focus')
  const at = shownRows.value.findIndex((r) => r.id === held?.closest<HTMLElement>('[data-table-row]')?.dataset.tableRow)
  if (at >= 0 && (at < left.from || at >= left.to)) held?.blur()
  if (left.from !== drawn.value.from || left.to !== drawn.value.to) seen.value = { ...seen.value, top: el.scrollTop }
}
// A short list's scroll is not followed, so the place it has reached is read when the rows become many.
watch(manyRows, (many) => {
  if (many && body.value !== null) seen.value = { ...seen.value, top: body.value.scrollTop }
})
let watcher: ResizeObserver | null = null
onMounted(() => {
  sizeUp()
  void bringIn(props.openId)
  if (typeof ResizeObserver !== 'undefined' && body.value !== null) {
    watcher = new ResizeObserver(sizeUp)
    watcher.observe(body.value)
  }
})
onBeforeUnmount(() => watcher?.disconnect())

function tick(id: string, on: boolean): void {
  const next = new Set(ticked.value)
  if (on) next.add(id)
  else next.delete(id)
  ticked.value = next
}
const tickedRows = computed(() => props.rows.filter((r) => ticked.value.has(r.id)))
const allTicked = computed(() => shownRows.value.length > 0 && shownRows.value.every((r) => ticked.value.has(r.id)))
/** Some of the rows shown are ticked and not all: the head's tick is drawn partly on. */
const someTicked = computed(() => !allTicked.value && shownRows.value.some((r) => ticked.value.has(r.id)))
function tickAll(on: boolean): void {
  ticked.value = on ? new Set(shownRows.value.map((r) => r.id)) : new Set()
}

/** A refused change, beside the cell it was made in: the row the refusal names, and its words. */
const problem = ref<{ at: string; row: string; words: string } | null>(null)
const cellId = (row: string, column: TableColumn) => `${row}:${column.key}`
/**
 * What is typed in a cell and not yet given, and the input it is typed in. A draw while it is held, as when a scroll moves the
 * drawn rows, shows it, where a field goes back to its value. It is deliberately not reactive, so that a key draws nothing.
 */
let typing: { at: string; text: string; input: HTMLInputElement } | null = null
/** Bumped when what is held is let go, so the one draw that follows hands each field the record's value as its model. A field draws
 *  its model again at the end of a commit, and one still holding the typed text would put that back. A key does not bump it. */
const letGoCount = ref(0)
watch(
  () => props.kind.name,
  () => {
    ticked.value = new Set()
    problem.value = null
    typing = null
  },
)
// A cell can vanish without being left, its row gone or hidden, and a browser need not say so. What was typed goes with it.
onUpdated(() => {
  if (typing !== null && !typing.input.isConnected) typing = null
})

const headUnit = (column: TableColumn): string => (column.quantity === undefined ? '' : (props.units.label(column.quantity) ?? ''))
const textOf = (record: Fields, column: TableColumn): string => cellText(props.kind, record, column, props.units)
function shownInCell(row: Row, column: TableColumn): string {
  void letGoCount.value // a draw depends on it, so that a let go draws
  return typing?.at === cellId(row.id, column) ? typing.text : textOf(row.record, column)
}
function hold(event: Event, row: Row, column: TableColumn): void {
  const input = event.target as HTMLInputElement
  typing = { at: cellId(row.id, column), text: input.value, input }
}
/** A cell's change given, or the cell left: what is held goes, and the cell shows the record's value again. No draw need follow. */
function letGo(row: Row, column: TableColumn): void {
  if (typing?.at !== cellId(row.id, column)) return
  typing.input.value = textOf(row.record, column)
  typing = null
  letGoCount.value++
}
/** A choice's options as its cell offers them: the blank first, then each value in its declared words. */
function choiceOptions(column: TableColumn, row: Row): { value: string; label: string }[] {
  const values = props.optionsOf(column, row)
  return choiceLabels(props.kind, column, values).map((label, i) => ({ value: i === 0 ? '' : values[i - 1]!, label }))
}
/** The groups a choice field declares, each with the values this cell offers. */
function choiceGroups(column: TableColumn, row: Row): { label: string; options: { value: string; label: string }[] }[] {
  const offered = new Set(props.optionsOf(column, row))
  return (props.kind.fields[column.field]?.groups ?? []).map((g) => ({ label: g.label, options: g.options.filter((o) => offered.has(o.value)) })).filter((g) => g.options.length > 0)
}
/** The options a cell shows outside its groups. */
function looseOptions(column: TableColumn, row: Row): { value: string; label: string }[] {
  const grouped = new Set((props.kind.fields[column.field]?.groups ?? []).flatMap((g) => g.options.map((o) => o.value)))
  return choiceOptions(column, row).filter((o) => !grouped.has(o.value))
}
/** The words a choice's cell shows for its value. */
function shownText(row: Row, column: TableColumn): string {
  const text = textOf(row.record, column)
  return text === '' ? text : (choiceOptions(column, row).find((o) => o.value === text)?.label ?? text)
}
/** A cell's text where the table shows rows only: a choice and a text in the words their field declares, a flag as yes or no. */
function readText(row: Row, column: TableColumn): string {
  if (column.kind === 'choice') return shownText(row, column)
  if (column.kind !== 'flag') return declaredText(row.record, column)
  const v = cellValue(row.record, column)
  return v === true ? 'yes' : v === false ? 'no' : ''
}
/** The words a text shown only holds: those its field declares for the value, else the value. */
function declaredText(record: Fields, column: TableColumn): string {
  const text = textOf(record, column)
  return props.kind.fields[column.field]?.options?.find((o) => o.value === text)?.label ?? text
}

const measure = measurer()
/** Counts the page's fonts loading, which the characters are measured again for. */
const fontsLoaded = ref(0)
if (typeof document !== 'undefined') void document.fonts?.ready.then(() => fontsLoaded.value++)
/** Each number, free text and choice column's width in px, over the rows shown. */
const widths = computed(() => {
  void fontsLoaded.value
  return columnWidths(props.kind, columns.value, shownRows.value, props.units, props.optionsOf, measure)
})
const widthOf = (column: TableColumn) => ({ width: `${widths.value.get(column.key)}px` })
/** Each column head's tooltip, and whether the head is drawn cut on its one line (tableHeads), by column. */
const heads = computed(() => {
  void fontsLoaded.value
  return new Map(columns.value.map((c) => [c.key, headTip(c, headUnit(c), !props.wrapHeads, measure)]))
})
/** The whole value, as the cell's tooltip, where its column is too narrow for it. */
const tipOf = (text: string, column: TableColumn): string | undefined =>
  isCut(text, widths.value.get(column.key) ?? 0, column.kind === 'choice' ? PAD + ARROW : PAD, measure) ? text : undefined
/** A text shown only, whole, as its tooltip where TEXT_CEILING cuts it; a number's none, and words a number column holds one as
 *  any text. The span has no padding. The measure is the fields' 13.5 px, a little wider than the table's own text, so a text
 *  that just fits may be given one too, and none that is cut goes without. */
const textTipOf = (text: string, column: TableColumn, record: Fields): string | undefined =>
  (column.kind !== 'number' || holdsWords(record, column)) && isCut(text, TEXT_CEILING, 0, measure) ? text : undefined
/** The cell that holds focus keeps its tooltip, or its lack of one, while it holds focus (heldTips). */
const tips = heldTips()
/** A cell's tooltip as drawn: its words where the cell is drawn in one (a focused cell's may be none), else null. */
const tipAt = (row: Row, column: TableColumn, tip: string | undefined): string | null => (tips.wraps(cellId(row.id, column), tip) ? (tip ?? '') : null)
/** The tooltip of each kind of cell as drawn: a text shown only, a field, a choice, a text a table that takes changes shows. */
const readTip = (r: Row, c: TableColumn) => tipAt(r, c, textTipOf(readText(r, c), c, r.record))
const fieldTip = (r: Row, c: TableColumn) => tipAt(r, c, tipOf(textOf(r.record, c), c))
const choiceTip = (r: Row, c: TableColumn) => tipAt(r, c, tipOf(shownText(r, c), c))
const declaredTip = (r: Row, c: TableColumn) => tipAt(r, c, textTipOf(declaredText(r.record, c), c, r.record))

// A cell is drawn in a Tooltip or alone from one set of bindings each, so a table of many rows mounts no wrapper on a cell with
// nothing to say.
/** A text shown only: its look and name, and a tab stop where it is drawn in a tooltip. */
const textAttrs = (row: Row, column: TableColumn, tipped: boolean) => ({
  class: 'aether-record-table__text',
  style: { maxWidth: `${TEXT_CEILING}px` },
  tabindex: tipped ? 0 : undefined,
  'data-cell': cellId(row.id, column),
})
/** A number's or a free text's field: what it holds and is named, and what typing, Enter, Escape, a paste and leaving it do. */
function fieldOf(row: Row, column: TableColumn) {
  const at = cellId(row.id, column)
  return {
    class: 'aether-record-table__input',
    inputmode: column.kind === 'number' ? 'decimal' : undefined,
    autocomplete: 'off',
    modelValue: shownInCell(row, column),
    readonly: column.readonly === true,
    style: widthOf(column),
    'aria-label': `${column.label} of ${row.id}`,
    'aria-invalid': problem.value?.at === at || undefined,
    'data-cell': at,
    onInput: (event: Event) => hold(event, row, column),
    onBlur: () => letGo(row, column),
    onChange: (event: Event) => commit(row, column, (event.target as HTMLInputElement).value),
    onKeydown: (event: KeyboardEvent) => {
      if (event.key === 'Enter') commit(row, column, (event.target as HTMLInputElement).value)
      else if (event.key === 'Escape') revert(event, row, column)
    },
    onPaste: (event: ClipboardEvent) => paste(event, row, column),
  }
}
/** A choice's select: the value and the options it offers, what it is named, and what a pick does. */
function choiceOf(row: Row, column: TableColumn) {
  const at = cellId(row.id, column)
  return {
    class: 'aether-record-table__input',
    modelValue: textOf(row.record, column),
    options: looseOptions(column, row),
    groups: choiceGroups(column, row),
    readonly: column.readonly === true,
    style: widthOf(column),
    'aria-label': `${column.label} of ${row.id}`,
    'aria-invalid': problem.value?.at === at || undefined,
    'data-cell': at,
    'onUpdate:modelValue': (value: string) => commit(row, column, value),
  }
}

/** Gives the values, and the column they were given in, to the app's `run`, and shows its refusal beside the cell. */
function take(at: string, column: TableColumn, values: RowValue[]): void {
  if (props.run === undefined) return
  const refused = props.run(column.field, values, column)
  if (refused !== null) {
    problem.value = { at, row: refused.row, words: values.length > 1 ? `Refused for ${refused.row}: ${refused.words}` : refused.words }
    return
  }
  problem.value = null
}

/** A cell left, or Enter pressed in it: its value goes to its row, or to every ticked row (cellChange). */
function commit(row: Row, column: TableColumn, typed: string | boolean): void {
  if (!edits.value) return
  const at = cellId(row.id, column)
  letGo(row, column)
  const out = cellChange(props.kind, row, column, typed, tickedRows.value, shown.value, props.units)
  if (out === null) return
  if ('refused' in out) {
    problem.value = { at, ...out.refused }
    return
  }
  take(at, column, out.values)
}

/** Several lines pasted into a cell: one to a row, from this row down (pasteRows). One line is an ordinary paste. */
function paste(event: ClipboardEvent, row: Row, column: TableColumn): void {
  if (!edits.value) return
  const out = pasteRows(props.kind, event.clipboardData?.getData('text/plain') ?? '', row, column, shownRows.value, props.rows, props.units)
  if (out === null) return
  event.preventDefault()
  const at = cellId(row.id, column)
  if ('refused' in out) {
    problem.value = { at, ...out.refused }
    return
  }
  take(at, column, out.values)
}

/** Escape puts the cell back as the record holds it. An input method composing keeps its Escape. */
function revert(event: KeyboardEvent, row: Row, column: TableColumn): void {
  if (event.isComposing) return
  if (typing !== null) letGoCount.value++
  typing = null
  ;(event.target as HTMLInputElement).value = textOf(row.record, column)
  if (problem.value?.at === cellId(row.id, column)) problem.value = null
}

const emptyWords = computed(() => props.empty ?? (props.query.trim() === '' ? `No ${props.kind.word} yet.` : `No ${props.kind.word} matches “${props.query}”.`))

// The row opened (in the app, or by a click on its id, or before the table was drawn) is drawn, and brought into sight.
async function bringIn(id: string | null): Promise<void> {
  if (id === null) return
  const at = shownRows.value.findIndex((r) => r.id === id)
  if (body.value !== null && at >= 0 && (at < drawn.value.from || at >= drawn.value.to)) {
    body.value.scrollTop = Math.max(0, at * seen.value.row - seen.value.height / 2)
    seen.value = { ...seen.value, top: body.value.scrollTop }
  }
  await nextTick()
  ;[...(body.value?.querySelectorAll<HTMLElement>('[data-table-row]') ?? [])].find((el) => el.dataset.tableRow === id)?.scrollIntoView?.({ block: 'nearest' })
}
watch(() => props.openId, bringIn)
</script>

<template>
  <div
    ref="body"
    :class="{ 'aether-record-table': true, 'aether-record-table--read': !edits, 'aether-record-table--no-ticks': !ticking, 'aether-record-table--one-line': !wrapHeads }"
    @scroll.passive="scrolled"
    @focusin="tips.focusIn"
    @focusout="tips.focusOut"
  >
    <table class="aether-record-table__table" :aria-rowcount="manyRows ? shownRows.length + 1 : undefined">
      <thead>
        <tr>
          <th v-if="ticking" class="aether-record-table__tick" scope="col">
            <Checkbox :model-value="allTicked" :mixed="someTicked" label="Tick every row" data-table-tick-all @update:model-value="tickAll" /><span class="aether-record-table__tickword">Select</span>
          </th>
          <th scope="col" class="aether-record-table__idhead">{{ idHead }}</th>
          <th
            v-for="c in columns"
            :key="c.key"
            scope="col"
            :class="{ 'aether-record-table__number': !edits && c.kind === 'number' }"
            :data-column="c.key"
          >
            <!-- A short head is a term the keyboard and a finger reach, its tooltip the field's full label. A head cut on its one
                 line is such a term whole, unit and all, its tooltip the label and the unit. -->
            <Tooltip v-if="heads.get(c.key)?.cut" term :text="heads.get(c.key)!.tip!" class="aether-record-table__headline"
              >{{ c.head }}<span v-if="headUnit(c)" class="aether-record-table__unit"> ({{ headUnit(c) }})</span></Tooltip
            >
            <template v-else>
              <Tooltip v-if="c.head !== c.label" term :text="c.label">{{ c.head }}</Tooltip><template v-else>{{ c.head }}</template
              ><span v-if="headUnit(c)" class="aether-record-table__unit"> ({{ headUnit(c) }})</span>
            </template>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="drawn.from > 0" class="aether-record-table__gap" aria-hidden="true" :style="gap(drawn.from)" data-table-gap>
          <td :colspan="columns.length + (ticking ? 2 : 1)" />
        </tr>
        <tr
          v-for="(r, i) in drawnRows"
          :key="r.id"
          :aria-rowindex="manyRows ? drawn.from + i + 2 : undefined"
          :class="{ 'aether-record-table__row--open': openId === r.id, 'aether-record-table__row--ticked': ticking && ticked.has(r.id) }"
          :aria-current="openId === r.id || undefined"
          :data-table-row="r.id"
        >
          <td v-if="ticking" class="aether-record-table__tick">
            <Checkbox :model-value="ticked.has(r.id)" :label="`Tick ${r.id}`" :data-table-tick="r.id" @update:model-value="tick(r.id, $event)" />
          </td>
          <th scope="row" class="aether-record-table__id">
            <button v-if="opens" type="button" class="aether-record-table__open" :data-table-open="r.id" @click="emit('open', r.id)">{{ r.id }}</button
            ><template v-else>{{ r.id }}</template>
          </th>
          <td
            v-for="c in columns"
            :key="c.key"
            :class="{
              'aether-record-table__cell--refused': problem?.at === cellId(r.id, c),
              'aether-record-table__number': !edits && c.kind === 'number',
              'aether-record-table__cell--words': !edits && holdsWords(r.record, c),
            }"
          >
            <template v-if="takesField(kind, r.record, c.field)">
              <!-- A value its column cuts is drawn in a tooltip that holds it whole, a text shown only then being a tab stop; a
                   value that fits is drawn alone, with no tooltip mounted. -->
              <template v-if="!edits">
                <Tooltip v-if="readTip(r, c) !== null" :text="readTip(r, c)!" placement="top"
                  ><span v-bind="textAttrs(r, c, true)">{{ readText(r, c) }}</span></Tooltip
                >
                <span v-else v-bind="textAttrs(r, c, false)">{{ readText(r, c) }}</span>
              </template>
              <template v-else-if="c.kind === 'number' || (c.kind === 'string' && textEdited)">
                <Tooltip v-if="fieldTip(r, c) !== null" :text="fieldTip(r, c)!" placement="top"><TextField v-bind="fieldOf(r, c)" /></Tooltip>
                <TextField v-else v-bind="fieldOf(r, c)" />
              </template>
              <template v-else-if="c.kind === 'choice'">
                <Tooltip v-if="choiceTip(r, c) !== null" :text="choiceTip(r, c)!" placement="top"><Select v-bind="choiceOf(r, c)" /></Tooltip>
                <Select v-else v-bind="choiceOf(r, c)" />
              </template>
              <Switch
                v-else-if="c.kind === 'flag'"
                :model-value="cellValue(r.record, c) === true"
                :readonly="c.readonly === true"
                :aria-label="`${c.label} of ${r.id}`"
                :data-cell="cellId(r.id, c)"
                @update:model-value="commit(r, c, $event)"
              />
              <template v-else>
                <Tooltip v-if="declaredTip(r, c) !== null" :text="declaredTip(r, c)!" placement="top"
                  ><span v-bind="textAttrs(r, c, true)">{{ declaredText(r.record, c) }}</span></Tooltip
                >
                <span v-else v-bind="textAttrs(r, c, false)">{{ declaredText(r.record, c) }}</span>
              </template>
              <span v-if="ownUnit(kind, r.record, c, units)" class="aether-record-table__unit"> {{ ownUnit(kind, r.record, c, units) }}</span>
            </template>
            <p v-if="problem?.at === cellId(r.id, c)" class="aether-record-table__issue" role="alert" data-cell-issue>
              <Badge class="aether-record-table__chip" tone="danger" edged wrap>{{ problem.words }}</Badge>
            </p>
          </td>
        </tr>
        <tr v-if="drawn.to < shownRows.length" class="aether-record-table__gap" aria-hidden="true" :style="gap(shownRows.length - drawn.to)" data-table-gap>
          <td :colspan="columns.length + (ticking ? 2 : 1)" />
        </tr>
      </tbody>
    </table>
    <p v-if="shownRows.length === 0" class="aether-record-table__none">{{ emptyWords }}</p>
  </div>
</template>

<style scoped>
/* The fixed head and first columns are painted in --aether-record-table-ground (ui-kit.css), the colour the table sits on. */
.aether-record-table {
  /* A Checkbox at its size under a coarse pointer, the head's word Select beside it, and the cell's padding each side.
     One length for the head and the rows, which Id's fixed place reads too; the word's room is in rem, as its type is. */
  --aether-record-table-tick: calc(var(--aether-touch-dense) + 12px + 2.5rem);
  flex: 1 1 auto;
  min-height: 0;
  /* Never wider than its holder, also in one that sets its items at their own width: the rows scroll
     here, under the fixed head and first columns, and the holder does not scroll them away. */
  max-width: 100%;
  overflow: auto;
  border-top: 1px solid var(--aether-line);
}
.aether-record-table__table {
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.8125rem;
  white-space: nowrap;
}
.aether-record-table__table th,
.aether-record-table__table td {
  padding: 3px 6px;
  border-bottom: 1px solid color-mix(in srgb, var(--aether-ink) 8%, transparent);
  text-align: left;
  /* A row's cells hold boxes of different heights (a field, a list, a switch, a tick, an id), and each
     sits on the middle of the row. The parts inside are inline, so they are set on the middle of their
     line too; left at the baseline, a tick or a switch, which holds no text, stands a few pixels high. */
  vertical-align: middle;
}
/* A Tooltip's anchor draws no box (display: contents), so the control or text it holds is set on the middle too. The
   anchor is the Tooltip's own span and carries its scope, not this one's, hence :deep: scoped here, the rule matched no
   anchor, and a cut text in a tooltip sat on the line's baseline, about 2.5px above the rest of its row. */
.aether-record-table__table tbody td > *,
.aether-record-table__table tbody td > :deep(.aether-tooltip__anchor > *),
.aether-record-table__table tbody th > * {
  vertical-align: middle;
}
.aether-record-table__table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--aether-record-table-ground);
  /* The head in small muted type, 36px high: a head of one line sits on the middle, and one that wraps grows upward. */
  box-sizing: border-box;
  height: 36px;
  padding-bottom: 10px;
  font-size: 0.6875rem;
  line-height: 15px;
  font-weight: 600;
  color: var(--aether-ink-soft);
  border-bottom: 1px solid color-mix(in srgb, var(--aether-ink) 20%, transparent);
  /* a column is as wide as its cells (records/core's column widths); its head wraps at its words within that */
  white-space: normal;
  vertical-align: bottom;
}
/* A row 38px high with its line: a field at its dense height and 2.5px each side. */
.aether-record-table__table tbody td,
.aether-record-table__table tbody th {
  box-sizing: border-box;
  height: 38px;
  padding-top: 2.5px;
  padding-bottom: 2.5px;
}
/* The head of the tick column: the word beside the head's tick, which names the column as Id names its own. */
.aether-record-table__tickword {
  margin-left: 6px;
  vertical-align: middle;
}
.aether-record-table__table thead .aether-record-table__tick,
.aether-record-table__table thead .aether-record-table__idhead,
.aether-record-table--one-line .aether-record-table__table thead th {
  white-space: nowrap;
}
/* A head held to one line (`wrapHeads` false) and cut: its column grows to TEXT_CEILING and no further, and the head is
   cut there with an ellipsis, its words in its tooltip. The term is the Tooltip's own span, hence :deep. */
.aether-record-table__table thead :deep(.aether-record-table__headline) {
  display: inline-block;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: top;
}
.aether-record-table__tick,
.aether-record-table__id,
.aether-record-table__idhead {
  position: sticky;
  z-index: 1;
  background: var(--aether-record-table-ground);
}
.aether-record-table__tick {
  box-sizing: border-box;
  left: 0;
  width: var(--aether-record-table-tick);
  min-width: var(--aether-record-table-tick);
  max-width: var(--aether-record-table-tick);
}
.aether-record-table__id,
.aether-record-table__idhead {
  left: var(--aether-record-table-tick);
  /* The fixed edge: a line, and a shade on the columns that scroll under it. */
  box-shadow:
    1px 0 0 var(--aether-line),
    6px 0 10px -6px rgba(0, 0, 0, 0.5);
}
.aether-record-table__table thead .aether-record-table__tick,
.aether-record-table__table thead .aether-record-table__idhead {
  z-index: 2;
}
/* No tick column: Id is the first column, fixed at the start edge. */
.aether-record-table.aether-record-table--no-ticks {
  --aether-record-table-tick: 0px;
}
/* A table that shows rows only holds text where the fields were, so each cell and its head keep 12px each side in place of
   a field's own inset. */
.aether-record-table--read .aether-record-table__table th,
.aether-record-table--read .aether-record-table__table td {
  padding-left: 12px;
  padding-right: 12px;
}
/* There a number column is set right, its head with it, and its figures are the mono face's, each one wide, so a column of
   results lines up by place. */
.aether-record-table__table .aether-record-table__number {
  text-align: right;
}
.aether-record-table__table td.aether-record-table__number {
  font-family: var(--aether-font-mono);
  font-variant-numeric: tabular-nums;
}
/* Words in a number column (a dash, "varies", a note) are not figures: set right with them, in the table's own face, in
   the soft ink, so a column of results reads its numbers first. */
.aether-record-table__table td.aether-record-table__cell--words {
  font-family: inherit;
  color: var(--aether-ink-soft);
}
/* A row's id in the row's ink at 600: plain text where the app does not listen for `open`, as a head of a row is read. */
.aether-record-table__id {
  font-weight: 600;
}
/* A row's id, which opens the record: a native button drawn as a link in the row's own ink and weight, where Button's link
   look would draw it in the primary tone.
   The padding is room round the letters for the pressed tint (ui-kit.css), which paints over it with
   rounded corners; the margin takes the padding back, so the letters and the row do not move. */
.aether-record-table__open {
  padding: 2px 4px;
  margin: -2px -4px;
  border-radius: 4px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.aether-record-table__row--ticked td,
.aether-record-table__row--ticked th {
  background-image: linear-gradient(color-mix(in srgb, var(--aether-cool) 6%, transparent), color-mix(in srgb, var(--aether-cool) 6%, transparent));
}
.aether-record-table__row--open td,
.aether-record-table__row--open th {
  background-image: linear-gradient(color-mix(in srgb, var(--aether-cool) 14%, transparent), color-mix(in srgb, var(--aether-cool) 14%, transparent));
}
.aether-record-table__table .aether-record-table__gap td {
  padding: 0;
  border: 0;
}
.aether-record-table__input {
  font-variant-numeric: tabular-nums;
}
.aether-record-table__cell--refused .aether-record-table__input {
  border-color: var(--aether-tone-danger);
}
/* A refusal's words stand beside the refused box, on the row's line. Under the box they made the row
   taller, and a row whose cells sit on its middle then set every other cell half their height below
   the box they belong with. */
.aether-record-table__issue {
  display: inline-block;
  margin: 0 0 0 8px;
  /* Its own width, up to 22em, so the column grows to hold the words and a narrow table scrolls. Sized
     by the cell instead, the words took the whole cell beside a box on the same line and ran under
     the next column. */
  width: max-content;
  max-width: 22em;
  white-space: normal;
  /* The words' look is the chip's (Badge, edged in the danger tone); this size is the measure of the width above. */
  font-size: 0.75rem;
}
/* The chip's lines are set closer than a Badge's own, so that words on two lines stay within the row's 38px. At a Badge's
   own line height they made the row taller, and every other cell of the row sat lower. */
.aether-record-table__issue .aether-record-table__chip {
  line-height: 1.25;
}
.aether-record-table__text {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* A cut text is a tab stop for its tooltip, ringed as the kit rings a term. */
.aether-record-table__text:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 1px;
  border-radius: 2px;
}
.aether-record-table__unit {
  color: var(--aether-cool);
  font-weight: 400;
}
.aether-record-table__none {
  margin: 12px 14px;
  font-size: 0.875rem;
}
</style>
