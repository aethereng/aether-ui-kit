<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import RecordTable from '@aether/ui-kit/records/table'
import SearchField from '@aether/ui-kit/controls/search-field'
import type { CellRefusal, KindDecl, Row, RowValue, Units } from '@aether/ui-kit/records/core'
import type { Schema } from '@aether/ui-kit/verbs'

/* The same kind of declaration a form reads: the table makes a column of each field it can edit
   in a cell. */
const num: Schema = { type: 'number' }
const MEMBERS: KindDecl = {
  name: 'members',
  word: 'member',
  fields: {
    depth: { schema: num, label: 'Depth', quantity: 'length' },
    grade: { schema: { enum: ['S235', 'S355'] }, label: 'Grade' },
    braced: { schema: { type: 'boolean' }, optional: true, label: 'Braced' },
    note: { schema: { type: 'string' }, optional: true, label: 'Note' },
  },
}
const UNITS: Units = {
  label: (q) => (q === 'length' ? 'mm' : undefined),
  shown: (v, q) => (q === 'length' ? v * 1000 : v),
  stored: (v, q) => (q === 'length' ? v / 1000 : v),
}

const rows = ref<Row[]>([
  { id: 'B1', record: { depth: 0.3, grade: 'S355', braced: true } },
  { id: 'B2', record: { depth: 0.3, grade: 'S355', braced: false } },
  { id: 'B3', record: { depth: 0.45, grade: 'S235', note: 'over the opening' } },
  { id: 'C1', record: { depth: 0.2, grade: 'S355' } },
])

/* The app's side of a change: one value per row, taken by all of them or by none. A refusal names
   the row and says why in the app's words, and the table shows them beside the cell. */
function run(field: string, values: readonly RowValue[]): CellRefusal | null {
  if (field === 'depth') {
    const bad = values.find((v) => typeof v.value === 'number' && v.value <= 0)
    if (bad) return { row: bad.id, words: 'A depth is more than 0' }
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
    <span class="g-variant">tick rows, then change a cell: every ticked row takes the value, or none does</span>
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
  </div>
</template>

<style scoped>
/* The table takes the example's width. */
.g-rt {
  align-items: stretch;
}
</style>
