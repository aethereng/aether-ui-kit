<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import FigureLine from '@aether/ui-kit/controls/figure-line'
import Button from '@aether/ui-kit/controls/button'
import type { FigureValue } from '@aether/ui-kit/controls/core'

/* The line is written once; the values arrive when they are known. `s` is not there until Measure is
   pressed, so the line shows the ellipsis in its place. `unused` is a value no template names, and
   draws nothing. */
const values = ref<Record<string, FigureValue>>({ t: 81.4, unused: 7 })
const measure = () => (values.value = { ...values.value, s: 12 })
const reset = () => (values.value = { t: 81.4, unused: 7 })

/* A value with its own text: the number stays in `value` and the words are the caller's. */
const flow: Record<string, FigureValue> = { q: { value: 2.5, text: '2.50' }, p: 1.8 }
</script>

<template>
  <div class="g-ex g-ex--full">
    <div class="g-field">
      <span class="g-variant">A value not there yet</span>
      <FigureLine template="Peak {t} °C after {s} s" :values="values" />
    </div>
    <div class="g-ex-row">
      <Button label="Measure" @click="measure" />
      <Button label="Reset" @click="reset" />
    </div>

    <div class="g-field">
      <span class="g-variant">Formatted, and a value with its own text</span>
      <FigureLine template="Flow {q} L/min at {p} bar" :values="flow" :format="(v) => v.toFixed(1)" />
    </div>

    <code class="g-ex-state">values = {{ JSON.stringify(values) }}</code>
  </div>
</template>
