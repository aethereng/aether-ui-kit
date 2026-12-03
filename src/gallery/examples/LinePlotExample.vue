<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import LinePlot from '@aether/ui-kit/viz/line-plot'
import type { LineSeries, PlotPlace } from '@aether/ui-kit/viz/core/plot'

/* Sample readings, invented for this page. The second run has a reading that is not a number, so its
   line breaks there. */
const series: LineSeries[] = [
  {
    id: 'run-1',
    label: 'Run 1',
    points: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => ({ x: t, y: [0, 4.2, 7.9, 10.6, 12.1, 12.6, 12.2, 11.1, 9.8][t]! })),
  },
  {
    id: 'run-2',
    label: 'Run 2',
    style: 'dashed',
    points: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => ({ x: t, y: [0, 3.1, 5.8, Number.NaN, 9.4, 10.3, 10.6, 10.4, 9.9][t]! })),
  },
  { id: 'first-guess', label: 'First guess', style: 'faint', points: [{ x: 0, y: 0 }, { x: 8, y: 14 }] },
]

/* The marker is the app's: a pick moves it, and the plot only draws it. */
const at = ref<PlotPlace | null>({ series: 'run-1', index: 5 })
const reading = ref<PlotPlace | null>(null)

/* A share from 0 to 1 keeps its axis from 0 to 1, whatever is drawn. */
const share: LineSeries[] = [
  { id: 'share', label: 'Share', points: [0, 1, 2, 3, 4, 5, 6].map((t) => ({ x: 1 + t, y: [0.12, 0.2, 0.31, 0.38, 0.41, 0.47, 0.52][t]! })) },
]
</script>

<template>
  <div class="g-ex g-ex--full">
    <div class="g-field">
      <span class="g-variant">Sample readings: three series, a reference and a mark</span>
      <LinePlot
        :series="series"
        :x="{ label: 'Time', unit: 's' }"
        :y="{ label: 'Level', unit: 'mm' }"
        :references="[{ y: 11.5, label: 'Limit 11.5' }]"
        :marks="[{ x: 5, y: 12.6, label: 'Highest' }]"
        :format="(v: number) => String(Number(v.toPrecision(4)))"
        :at="at"
        @read="reading = $event"
        @pick="at = $event"
      />
    </div>
    <code class="g-ex-state">read = {{ JSON.stringify(reading) }} · at = {{ JSON.stringify(at) }}</code>

    <div class="g-field">
      <span class="g-variant">Fixed ends, and an axis that does not hold 0</span>
      <LinePlot
        :series="share"
        :x="{ label: 'Day', zero: false }"
        :y="{ label: 'Share', range: [0, 1] }"
        :height="180"
        :format="(v: number) => String(Number(v.toPrecision(3)))"
      />
    </div>
  </div>
</template>
