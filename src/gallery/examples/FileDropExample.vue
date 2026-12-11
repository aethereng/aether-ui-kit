<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref, useTemplateRef } from 'vue'
import FileDrop from '@aether/ui-kit/controls/file-drop'
import Button from '@aether/ui-kit/controls/button'

/* A choice and a drop emit the same `choose`. `accept` is a hint to the chooser only, so the page
   checks what it is given. */
const last = ref('nothing yet')
function choose(files: File[]): void {
  last.value = files.map((f) => `${f.name} (${f.size} bytes)`).join(', ')
}

/* open() is exposed, for a menu item or a toolbar button elsewhere on the page. */
const drop = useTemplateRef<InstanceType<typeof FileDrop>>('drop')
</script>

<template>
  <div class="g-ex g-ex--full">
    <span class="g-variant">one model file, chosen or dropped</span>
    <FileDrop ref="drop" label="Open a model file" accept=".json,application/json" drop-text="or drop one here" @choose="choose" />
    <code class="g-ex-state">choose = {{ last }}</code>
  </div>

  <div class="g-ex">
    <span class="g-variant">open() from a button elsewhere</span>
    <Button label="Open…" @click="drop?.open()" />
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">several files</span>
    <FileDrop label="Add drawings" accept=".pdf,.dxf" multiple drop-text="or drop them here" @choose="choose" />
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">disabled</span>
    <FileDrop label="Open a model file" drop-text="or drop one here" disabled />
  </div>
</template>
