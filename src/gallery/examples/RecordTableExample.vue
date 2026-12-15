<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import RecordTable from '@aether/ui-kit/records/table'
import SearchField from '@aether/ui-kit/controls/search-field'
import type { CellRefusal, KindDecl, Row, RowValue, TableColumn, Units } from '@aether/ui-kit/records/core'
import type { Schema } from '@aether/ui-kit/verbs'

/* The same kind of declaration a form reads: the table makes a column of each field it can edit
   in a cell, and three of a vector, one per axis. A kind this wide scrolls sideways under the
   fixed tick and Id columns. */
const num: Schema = { type: 'number' }
const vector: Schema = { type: 'array', items: num, minItems: 3, maxItems: 3 }
const release: Schema = { enum: ['fixed', 'pinned'] }
const MEMBERS: KindDecl = {
  name: 'members',
  word: 'member',
  fields: {
    ends: { schema: { type: 'string' }, label: 'Ends' },
    section: { schema: { enum: ['HEA 200', 'HEA 300', 'IPE 300'] }, label: 'Section' },
    depth: { schema: num, label: 'Depth', quantity: 'length' },
    grade: { schema: { enum: ['S235', 'S355'] }, label: 'Grade' },
    releaseStart: { schema: release, optional: true, label: 'Release start' },
    releaseEnd: { schema: release, optional: true, label: 'Release end' },
    z: { schema: vector, optional: true, label: 'z axis', control: 'vector' },
    braced: { schema: { type: 'boolean' }, optional: true, label: 'Braced' },
    note: { schema: { type: 'string' }, optional: true, label: 'Note' },
  },
}
const UNIT_LABELS: Record<string, string> = { length: 'mm', force: 'kN', moment: 'kN·m' }
const UNITS: Units = {
  label: (q) => UNIT_LABELS[q],
  shown: (v, q) => (q === 'length' ? v * 1000 : q === 'force' || q === 'moment' ? v / 1000 : v),
  stored: (v, q) => (q === 'length' ? v / 1000 : q === 'force' || q === 'moment' ? v * 1000 : v),
}

/* Results: a table with no `run` shows its rows only, each cell its text and each number set right, with no tick column.
   Its id column is headed Member and its heads keep to one line; it stays fixed while the rest scroll sideways, and an id
   opens its record, as the app listens for `open` (with no listener, ids are plain text). A number field whose schema
   also takes a string shows the words a record gives in place of a number: C1's torsion was not run. */
const force = (label: string, short: string): KindDecl['fields'][string] => ({ schema: num, label, short, quantity: 'force' })
const moment = (label: string, short: string): KindDecl['fields'][string] => ({ schema: num, label, short, quantity: 'moment' })
const PEAKS: KindDecl = {
  name: 'peaks',
  word: 'member',
  fields: {
    n: force('Axial force', 'N'),
    vy: force('Shear force y', 'Vy'),
    vz: force('Shear force z', 'Vz'),
    t: { ...moment('Torsion', 'T'), schema: { anyOf: [num, { type: 'string' }] } },
    my: moment('Bending moment y', 'My'),
    mz: moment('Bending moment z', 'Mz'),
    governs: { schema: { enum: ['bending', 'shear', 'axial'] }, label: 'Governs', options: [
      { value: 'bending', label: 'Bending' },
      { value: 'shear', label: 'Shear' },
      { value: 'axial', label: 'Axial' },
    ] },
    passes: { schema: { type: 'boolean' }, label: 'Passes' },
  },
}
const peaks: Row[] = [
  { id: 'B1', record: { n: -20000, vy: 0, vz: 46800, t: 0, my: -46900, mz: 0, governs: 'bending', passes: true } },
  { id: 'B2', record: { n: -20000, vy: 0, vz: 73200, t: 0, my: -46900, mz: 0, governs: 'shear', passes: true } },
  { id: 'B3', record: { n: 1250, vy: 310, vz: 58400, t: 120, my: 61300, mz: -540, governs: 'bending', passes: false } },
  { id: 'C1', record: { n: -120000, vy: 4200, vz: 0, t: 'not run', my: 0, mz: 8900, governs: 'axial', passes: true } },
]

const rows = ref<Row[]>([
  { id: 'B1', record: { ends: 'n1, n2', section: 'HEA 300', depth: 0.3, grade: 'S355', z: [0, 0, 1], braced: true } },
  { id: 'B2', record: { ends: 'n2, n3', section: 'HEA 300', depth: 0.3, grade: 'S355', releaseEnd: 'pinned', z: [0, 0, 1], braced: false } },
  { id: 'B3', record: { ends: 'n3, n4', section: 'IPE 300', depth: 0.45, grade: 'S235', z: [0, 0, 1], note: 'over the opening' } },
  { id: 'C1', record: { ends: 'n1, n5', section: 'HEA 200', depth: 0.2, grade: 'S355', releaseStart: 'fixed', z: [1, 0, 0] } },
])

/* The app's side of a change: one value per row, taken by all of them or by none, and the column
   it was made in, whose label names the field and, for a number of a vector, its axis. A refusal
   names the row and says why in the app's words, and the table shows them beside the cell. */
function run(field: string, values: readonly RowValue[], column: TableColumn): CellRefusal | null {
  if (field === 'depth') {
    const bad = values.find((v) => typeof v.value === 'number' && v.value <= 0)
    if (bad) return { row: bad.id, words: 'A depth is more than 0' }
  }
  if (field === 'z') {
    const flat = values.find((v) => Array.isArray(v.value) && v.value.every((n) => n === 0))
    if (flat) return { row: flat.id, words: `${column.label}: the axis needs a length` }
  }
  const given = new Map(values.map((v) => [v.id, v.value]))
  rows.value = rows.value.map((r) => (given.has(r.id) ? { ...r, record: { ...r.record, [field]: given.get(r.id) } } : r))
  return null
}

const query = ref('')
const ticked = ref<ReadonlySet<string>>(new Set())
const openId = ref<string | null>(null)
</script>

<template>
  <div class="g-ex g-ex--full g-rt">
    <span class="g-variant">tick rows, then change a cell</span>
    <SearchField v-model="query" placeholder="Search the members…" />
    <RecordTable
      v-model:ticked="ticked"
      :kind="MEMBERS"
      :rows="rows"
      :run="run"
      :units="UNITS"
      :query="query"
      :open-id="openId"
      empty="No member matches the search."
      @open="openId = $event"
    />
    <code class="g-ex-state">ticked = {{ [...ticked].join(', ') || 'none' }} · open = {{ openId ?? 'none' }}</code>
    <span class="g-variant">no run: results, shown only</span>
    <div class="g-rt-results">
      <RecordTable :kind="PEAKS" :rows="peaks" :units="UNITS" :open-id="openId" id-head="Member" :wrap-heads="false" @open="openId = $event" />
    </div>
  </div>
</template>

<style scoped>
/* The table takes the example's width. */
.g-rt {
  align-items: stretch;
}
/* The results in a narrower box, so the columns past it scroll sideways under the fixed Id. */
.g-rt-results {
  max-width: 440px;
}
</style>
