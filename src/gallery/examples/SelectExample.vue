<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Select from '@aether/ui-kit/controls/select'
import type { SelectGroup } from '@aether/ui-kit/controls/core'

const solvent = ref('etoh')
const channel = ref('t-2')

const solvents = [
  { value: 'h2o', label: 'Water' },
  { value: 'etoh', label: 'Ethanol' },
  { value: 'meoh', label: 'Methanol' },
  { value: 'dcm', label: 'Dichloromethane', disabled: true },
]

/* Groups are structure, not decoration. Flattened into one list, a channel that is MEASURED and one
   that is COMPUTED from other channels become indistinguishable; and `subtitle` is what lets two
   similarly named rows tell themselves apart. */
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

    <!-- Same value in both, so the only difference on screen is `disabled`: dimmed as the kit's other
         unavailable controls are, and it opens nothing. -->
    <div class="g-ex-row g-sel-pair">
      <label class="g-field"><span class="g-variant">Enabled</span>
        <Select v-model="solvent" :options="solvents" />
      </label>
      <label class="g-field"><span class="g-variant">Disabled</span>
        <Select v-model="solvent" :options="solvents" disabled />
      </label>
    </div>

    <code class="g-ex-state">solvent = {{ solvent }} · channel = {{ channel }}</code>
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-sel {
  max-width: 340px;
}
/* The pair shares the column evenly. */
.g-sel-pair {
  align-self: stretch;
  flex-wrap: nowrap;
}
.g-sel-pair > * {
  flex: 1 1 0;
}
</style>
