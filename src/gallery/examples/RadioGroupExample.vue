<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import RadioGroup from '@aether/ui-kit/controls/radio-group'
import type { RadioOption } from '@aether/ui-kit/controls/core'

/* A VALUE: picking one changes what the curve beside it shows. Nothing appears or disappears, so
   there is no panel to announce. */
const smoothing = ref('raw')
const smoothings: RadioOption[] = [
  { value: 'raw', label: 'Raw' },
  { value: 'mean', label: 'Rolling mean' },
  { value: 'savgol', label: 'Savitzky–Golay', disabled: true },
]

/* A TAB STRIP, for contrast: choosing swaps the fields below it. Same pixels, different thing to
   say; and the two sit side by side here because that is the only decision worth making when you
   reach for either. */
const source = ref<'sensor' | 'manual'>('sensor')
</script>

<template>
  <div class="g-ex">
    <div class="g-field">
      <span class="g-variant">Smoothing: one option unavailable</span>
      <RadioGroup v-model="smoothing" :options="smoothings" aria-label="Smoothing" />
    </div>

    <div class="g-field">
      <span class="g-variant">Source: joined</span>
      <RadioGroup
        v-model="source"
        variant="joined"
        :options="[
          { value: 'sensor', label: 'Sensor' },
          { value: 'manual', label: 'Manual' },
        ]"
        aria-label="Source"
      />
      <span class="g-rg-swap">{{ source === 'sensor' ? 'channel · sample rate' : 'value · recorded at' }}</span>
    </div>

    <code class="g-ex-state">smoothing = {{ smoothing }} · source = {{ source }}</code>
  </div>
</template>

<style scoped>
.g-rg-swap {
  font-size: 12px;
  color: var(--aether-faint);
}
</style>
