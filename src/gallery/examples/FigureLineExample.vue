<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import FigureLine from '@aether/ui-kit/controls/figure-line'
import Button from '@aether/ui-kit/controls/button'
import { copyFullValues, largestOf, resultText, type FigureValue } from '@aether/ui-kit/controls/core'

/* The line is written once; the values arrive when they are known. `s` is not there until Measure is
   pressed, so the line shows the ellipsis in its place. `unused` is a value no template names, and
   draws nothing. */
const values = ref<Record<string, FigureValue>>({ t: 81.4, unused: 7 })
const measure = () => (values.value = { ...values.value, s: 12 })
const reset = () => (values.value = { t: 81.4, unused: 7 })

/* A value with its own text: the number stays in `value` and the words are the caller's. */
const flow: Record<string, FigureValue> = { q: { value: 2.5, text: '2.50' }, p: 1.8 }

/* Computed results, each shown by resultText against the largest value of its own quantity: the
   moments are one quantity, so the hinge's 1.388e-20 is noise beside the crown's 46.9. */
const moments = [46.9, 1.388e-20]
const shown = (value: number, largest = Math.abs(value)): FigureValue => ({ value, text: resultText(value, largest) })
const results: Record<string, FigureValue> = {
  u: shown(19.35),
  m: shown(46.9, largestOf(moments)),
  h: shown(1.388e-20, largestOf(moments)),
  e: shown(0.00012),
}
/* One quantity down a table's column: the reactions at four supports. */
const reactions = [-20.96, 33.1, 46.8, -0.04]
/* Copying from the lines below puts the full values on the clipboard; this shows what it put there. */
const copied = ref('')
const onCopy = (e: ClipboardEvent) => (copied.value = copyFullValues(e) ?? copied.value)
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

    <div class="g-field g-results" @copy="onCopy">
      <span class="g-variant">Computed results: three figures, noise as 0, no e; copy gives the full value</span>
      <FigureLine template="Peak deflection {u} mm" :values="results" />
      <FigureLine template="Moment at the crown {m} kN·m, at the hinge {h} kN·m" :values="results" />
      <FigureLine template="Peak strain {e}" :values="results" />
    </div>
    <code class="g-ex-state">copied = {{ copied || 'select a line above and copy it' }}</code>

    <div class="g-field">
      <span class="g-variant">A column of results: each value alone, and with column, to the last place of the largest</span>
      <table class="g-column">
        <thead>
          <tr><th scope="col">Support</th><th scope="col">Alone (kN)</th><th scope="col">column (kN)</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in reactions" :key="i">
            <td>{{ i + 1 }}</td>
            <td class="g-column__n">{{ resultText(r, largestOf(reactions)) }}</td>
            <td class="g-column__n">{{ resultText(r, largestOf(reactions), { column: true }) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
/* Result numerals in the mono face, in figures of one width. */
.g-results :deep(.aether-figure-line__value) {
  font-family: var(--aether-font-mono);
}
.g-column {
  border-collapse: collapse;
}
.g-column th,
.g-column td {
  padding: 4px 12px;
  border-bottom: 1px solid var(--aether-line);
  text-align: left;
}
.g-column th:not(:first-child),
.g-column__n {
  text-align: right;
  font-family: var(--aether-font-mono);
  font-variant-numeric: tabular-nums;
}
</style>
