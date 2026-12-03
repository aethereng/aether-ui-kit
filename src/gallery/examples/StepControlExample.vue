<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import StepControl from '@aether/ui-kit/controls/step-control'
import type { StepItem } from '@aether/ui-kit/controls/core'

/* Five steps of a walk-through. Back, a dot or Next asks for a step and the page takes it; the
   control turns nothing on its own, and takes no key outside its own focus. */
const step = ref('load')
const steps: StepItem[] = [
  { id: 'model', label: 'Model' },
  { id: 'load', label: 'Load' },
  { id: 'run', label: 'Run' },
  { id: 'read', label: 'Read' },
  { id: 'check', label: 'Check' },
]

/* Twelve steps, to show what gives way in a narrow holder: the dots wrap, the buttons and the
   count keep their size. */
const many = ref('s1')
const twelve: StepItem[] = Array.from({ length: 12 }, (_, i) => ({ id: `s${i + 1}`, label: `Step ${i + 1}` }))
</script>

<template>
  <div class="g-ex g-ex--full">
    <div class="g-field">
      <span class="g-variant">Five steps</span>
      <StepControl v-model="step" :steps="steps" back-label="Back" next-label="Next" aria-label="Step" />
    </div>

    <div class="g-field">
      <span class="g-variant">Twelve steps, the count in other words</span>
      <StepControl
        v-model="many"
        :steps="twelve"
        back-label="Back"
        next-label="Next"
        :count-label="(n, total) => `Step ${n} / ${total}`"
        aria-label="Step"
      />
    </div>

    <div class="g-field">
      <span class="g-variant">Disabled</span>
      <StepControl model-value="run" :steps="steps" back-label="Back" next-label="Next" aria-label="Step, disabled" disabled />
    </div>

    <code class="g-ex-state">step = {{ step }} · many = {{ many }}</code>
  </div>
</template>
