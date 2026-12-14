<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Dialog from '@aether/ui-kit/controls/dialog'
import Button from '@aether/ui-kit/controls/button'
import PropertyEditor from '@aether/ui-kit/property-editor'
import type { FieldDescriptor, FieldValues } from '@aether/ui-kit/property-editor/core'

const open = ref(false)
const locked = ref(false)
const keys = ref(false)

/* labelPlacement="inside" is what a dialog wants: the form is the dialog's content, and two lines
   per field in something that already scrolls is the cost this exists to remove. */
const fields: FieldDescriptor[] = [
  { key: 'volume', label: 'Volume', type: 'number', min: 0, suffix: 'mL' },
  { key: 'temp', label: 'Temperature', type: 'number', min: 0, suffix: '°C' },
  { key: 'rate', label: 'Feed rate', type: 'number', min: 0, step: 0.1, suffix: 'mL/min' },
  { key: 'grade', label: 'Grade', type: 'enum', options: [
    { value: 'a', label: 'Grade A' }, { value: 'b', label: 'Grade B' } ] },
]
const values: FieldValues = { volume: 400, temp: 65, rate: 8.6, grade: 'a' }
const out = ref<FieldValues>({ ...values })
</script>

<template>
  <div class="g-ex-row">
    <Button label="Open dialog" tone="primary" @click="open = true" />
    <Button :label="locked ? 'Dismissible: off' : 'Dismissible: on'" @click="locked = !locked" />

    <!-- <dialog> carries the parts that are usually hand-rolled and usually wrong: the top layer
         (so nothing an ancestor clips can clip it), a real focus trap, `inert` on the page behind,
         Escape, ::backdrop, and focus returned to whatever opened it. The component adds a scroll
         lock and a backdrop click, which are the two the platform leaves out. On a window under 768 px
         (sheetBelow) it is a sheet on the window's foot, the footer's buttons sharing the row. -->
    <Dialog v-model:open="open" title="Run settings" :dismissible="!locked">
      <PropertyEditor
        label-placement="inside"
        :fields="fields"
        :model-value="values"
        @update:model-value="out = $event"
      />
      <template #footer>
        <Button label="Cancel" @click="open = false" />
        <Button label="Apply" tone="primary" @click="open = false" />
      </template>
    </Dialog>

    <code class="g-ex-state">values = {{ JSON.stringify(out) }}</code>
  </div>

  <div class="g-ex-row">
    <!-- placement="top-end": a small sheet in the window's top end corner, under the header, for a list
         beside what opened it. Modal as the centred one is. -->
    <Button label="Keyboard shortcuts" :aria-expanded="keys" @click="keys = true" />
    <Dialog v-model:open="keys" title="Keyboard shortcuts" placement="top-end" max-width="300px">
      <dl class="g-keys">
        <dt><kbd>?</kbd></dt>
        <dd>Show this list</dd>
        <dt><kbd>N</kbd></dt>
        <dd>A new card</dd>
        <dt><kbd>Esc</kbd></dt>
        <dd>Close</dd>
      </dl>
    </Dialog>
  </div>
</template>

<style scoped>
.g-keys {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 7px 12px;
  margin: 0;
  font-size: var(--aether-control-font-size);
}
.g-keys dt,
.g-keys dd {
  margin: 0;
}
</style>

