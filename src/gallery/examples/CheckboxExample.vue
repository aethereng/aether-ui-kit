<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { computed, ref } from 'vue'
import Checkbox from '@aether/ui-kit/controls/checkbox'

const layers = ref([
  { name: 'Rivers', on: true },
  { name: 'Roads', on: true },
  { name: 'Contours', on: false },
])

/* The group's own key says what its rows say. The caller works it out and the control only draws it. */
const onCount = computed(() => layers.value.filter((l) => l.on).length)
const all = computed(() => onCount.value === layers.value.length)
const some = computed(() => onCount.value > 0 && !all.value)

function setAll(on: boolean) {
  for (const l of layers.value) l.on = on
}

const locked = ref(true)

const variants = ['key', 'round', 'square'] as const
const picks = ref({ key: false, round: false, square: false })
</script>

<template>
  <div class="g-ex">
    <Checkbox :model-value="all" :mixed="some" @update:model-value="setAll">All layers</Checkbox>

    <div class="g-cb-rows">
      <Checkbox v-for="l in layers" :key="l.name" v-model="l.on">{{ l.name }}</Checkbox>
      <Checkbox v-model="locked" disabled>Boundaries, locked by the map</Checkbox>
    </div>

    <!-- Off, on and partly on. `label` names a key with no words beside it. -->
    <span class="g-variant">no words: off, on, partly on</span>
    <div class="g-ex-row">
      <Checkbox :model-value="false" label="Off" />
      <Checkbox :model-value="true" label="On" />
      <Checkbox :model-value="false" mixed label="Partly on" />
    </div>

    <!-- `variant` draws a round or a square box: a flat ring off, and the same light with a check on. -->
    <span class="g-variant">variant: key, round, square; each off, on, partly on, disabled</span>
    <div v-for="v in variants" :key="v" class="g-ex-row g-cb-variant">
      <Checkbox v-model="picks[v]" :variant="v">{{ v }}</Checkbox>
      <Checkbox :model-value="true" :variant="v" :label="`${v}, on`" />
      <Checkbox :model-value="false" mixed :variant="v" :label="`${v}, partly on`" />
      <Checkbox :model-value="true" disabled :variant="v" :label="`${v}, disabled`" />
    </div>

    <code class="g-ex-state">{{ onCount }} of {{ layers.length }} on</code>
  </div>
</template>

<style scoped>
/* The list under its group key, indented and as dense as a list of layers is in use: this is the
   part's own density, not the gallery's spacing. */
.g-cb-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
  padding-left: 23px;
}
/* A variant's states side by side, its name on the first, as the rows above are set. */
.g-cb-variant {
  gap: 14px;
}
.g-cb-variant > :first-child {
  min-width: 76px;
}
</style>
