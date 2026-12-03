<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { reactive, ref } from 'vue'
import RecordField from '@aether/ui-kit/records/field'
import { formFields, type FieldView, type KindDecl, type Units } from '@aether/ui-kit/records/core'
import type { Json, Schema } from '@aether/ui-kit/verbs'

/* A kind is the app's declaration of one sort of record: its fields, each a JSON schema with the
   words to show. formFields turns it into the fields a form draws, each in the control its schema
   and declaration call for. */
const num: Schema = { type: 'number' }
const MEMBERS: KindDecl = {
  name: 'members',
  word: 'member',
  fields: {
    depth: { schema: num, label: 'Depth', quantity: 'length' },
    start: {
      schema: { type: 'array', items: num, minItems: 3, maxItems: 3 },
      optional: true,
      label: 'Start point',
      quantity: 'length',
      control: 'vector',
    },
    grade: { schema: { enum: ['S235', 'S355'] }, label: 'Grade' },
    braced: { schema: { type: 'boolean' }, optional: true, label: 'Braced' },
    note: { schema: { type: 'string' }, optional: true, label: 'Note' },
    mass: { schema: num, optional: true, label: 'Mass', quantity: 'mass', readonly: true },
  },
}
const fields: FieldView[] = formFields(MEMBERS, '', { ids: () => [] })
const fieldOf = (name: string) => fields.find((f) => f.name === name)!

/* The record keeps SI units; the person reads and types in the app's. The field converts both ways
   and never learns what a millimetre is. */
const WORDS: Record<string, string> = { length: 'mm', mass: 'kg' }
const UNITS: Units = {
  label: (q) => WORDS[q],
  shown: (v, q) => (q === 'length' ? v * 1000 : v),
  stored: (v, q) => (q === 'length' ? v / 1000 : v),
}

const record = reactive<Record<string, Json | undefined>>({
  depth: 0.3,
  start: [0, 0, 0],
  grade: 'S355',
  braced: true,
  mass: 54.2,
})
/* A value the field could not read comes back as words, and the app shows them on the field. */
const issues = ref<Record<string, string>>({})
function commit(name: string, value: Json) {
  record[name] = value
  issues.value = { ...issues.value, [name]: '' }
}
function refuse(name: string, words: string) {
  issues.value = { ...issues.value, [name]: words }
}
</script>

<template>
  <div class="g-ex g-ex--full g-rf">
    <span class="g-variant">a number, typed in mm and kept in m: given on Enter or on leaving the box</span>
    <RecordField
      :field="fieldOf('depth')"
      :value="record.depth"
      :units="UNITS"
      :issue="issues.depth || undefined"
      @commit="commit('depth', $event)"
      @invalid="refuse('depth', $event)"
    />

    <span class="g-variant">three numbers, x, y and z, given together when the group is left</span>
    <RecordField
      :field="fieldOf('start')"
      :value="record.start"
      :units="UNITS"
      :issue="issues.start || undefined"
      @commit="commit('start', $event)"
      @invalid="refuse('start', $event)"
    />

    <span class="g-variant">a choice from the schema's values, a flag, and a free text</span>
    <RecordField :field="fieldOf('grade')" :value="record.grade" @commit="commit('grade', $event)" />
    <RecordField :field="fieldOf('braced')" :value="record.braced" @commit="commit('braced', $event)" />
    <RecordField
      :field="fieldOf('note')"
      :value="record.note"
      :placeholder="'none yet'"
      @commit="commit('note', $event)"
    />

    <span class="g-variant">read only: shown in its unit, and it gives nothing</span>
    <RecordField :field="fieldOf('mass')" :value="record.mass" :units="UNITS" />

    <code class="g-ex-state">record = {{ JSON.stringify(record) }}</code>
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-rf {
  max-width: 380px;
  align-items: stretch;
}
</style>
