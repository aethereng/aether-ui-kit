<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Select from '@aether/ui-kit/controls/select'
import Button from '@aether/ui-kit/controls/button'
import type { SelectGroup } from '@aether/ui-kit/controls/core'

const solvent = ref('etoh')
const channel = ref('t-2')
const analysis = ref('linear')
/* An analysis runs on every pick: another one on update:modelValue, and the shown one again on repick. */
const runs = ref(0)

const analyses = [
  { value: 'linear', label: 'Linear static' },
  { value: 'nonlinear', label: 'Nonlinear static' },
  { value: 'modal', label: 'Modal' },
]

const solvents = [
  { value: 'h2o', label: 'Water' },
  { value: 'etoh', label: 'Ethanol' },
  { value: 'meoh', label: 'Methanol' },
  { value: 'dcm', label: 'Dichloromethane', disabled: true },
]

/* Groups are structure: flattened into one list, a channel that is MEASURED and one that is
   COMPUTED from other channels become indistinguishable; and `subtitle` is what lets two similarly
   named rows tell themselves apart. */
const channelGroups: SelectGroup[] = [
  {
    label: 'Measured',
    options: [
      { value: 't-1', label: 'T-1 · inlet' },
      { value: 't-2', label: 'T-2 · reactor' },
    ],
  },
  {
    label: 'Derived',
    options: [
      { value: 'dt', label: 'ΔT', subtitle: 'T-2 − T-1' },
      { value: 'q', label: 'Heat duty', subtitle: 'ṁ · cp · ΔT' },
    ],
  },
]
</script>

<template>
  <div class="g-ex g-ex--full g-sel">
    <label class="g-field"><span class="g-variant">Solvent: a flat list</span>
      <Select v-model="solvent" :options="solvents" />
    </label>

    <label class="g-field"><span class="g-variant">Channel: two kinds of thing, so two groups</span>
      <Select v-model="channel" :groups="channelGroups" />
    </label>

    <!-- The same value as the first, so the only difference on screen is `disabled`: dimmed as the
         kit's other unavailable controls are, and it opens nothing. -->
    <label class="g-field"><span class="g-variant">Disabled</span>
      <Select v-model="solvent" :options="solvents" disabled />
    </label>

    <!-- compact: a button's height, text and corner, so it stands level with the icon Button beside it. Picking the
         shown analysis again emits repick, which runs it again. -->
    <div class="g-field" data-g-select-compact><span class="g-variant">Compact: in a row of buttons</span>
      <div class="g-sel-row">
        <Select v-model="analysis" size="compact" :options="analyses" aria-label="Analysis" @update:model-value="runs++" @repick="runs++" />
        <Button label="Analysis settings" label-hidden>
          <template #icon>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="2.2" /><path d="M8 1.6v2M8 12.4v2M1.6 8h2M12.4 8h2" /></svg>
          </template>
        </Button>
      </div>
    </div>

    <!-- variant="filled": the filled Button's ground, edge and shadow, so a choice stands as the filled buttons of an
         app's bar do. -->
    <div class="g-field" data-g-select-filled><span class="g-variant">Filled: in a bar of filled buttons</span>
      <div class="g-sel-row">
        <Select v-model="analysis" variant="filled" size="compact" :options="analyses" aria-label="Analysis in the bar" @update:model-value="runs++" @repick="runs++" />
        <Button variant="filled" label="Export" />
      </div>
    </div>

    <code class="g-ex-state">solvent = {{ solvent }} · channel = {{ channel }} · analysis = {{ analysis }} · runs = {{ runs }}</code>
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-sel {
  max-width: 340px;
}
.g-sel-row {
  display: flex;
  gap: 6px;
  align-items: center;
}
</style>
