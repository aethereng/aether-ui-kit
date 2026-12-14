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

/* A playhead a person seeks: its place along the path, counted in points, held as a v-model. The path
   turns back on itself after its peak, so two points share a displacement; a press is told which by
   its height. */
const path: LineSeries[] = [
  {
    id: 'path',
    label: 'Path',
    points: [
      [0, 0], [0.4, 0.31], [0.8, 0.58], [1.3, 0.79], [1.9, 0.93], [2.6, 1.0], [3.2, 0.97], [3.5, 0.86], [3.4, 0.72], [3.1, 0.61],
    ].map(([x, y]) => ({ x: x!, y: y! })),
  },
]
const step = ref(4)

/* A share from 0 to 1 keeps its axis from 0 to 1, whatever is drawn. */
const share: LineSeries[] = [
  { id: 'share', label: 'Share', points: [0, 1, 2, 3, 4, 5, 6].map((t) => ({ x: 1 + t, y: [0.12, 0.2, 0.31, 0.38, 0.41, 0.47, 0.52][t]! })) },
]

/* With `values` the plot prints each line's ends and its peak, the point of the largest size, in the
   kit's result figures. */
const moment: LineSeries[] = [
  {
    id: 'moment',
    label: 'Moment',
    points: [0, 1, 2, 3, 4, 5, 6].map((t) => ({ x: t, y: [-20.04, 4.13, 18.62, 24.31, 21.47, 10.25, -8.416][t]! })),
  },
]

/* With variant="diagram", a member's diagrams along its 6 m: compact, no axes, the area to zero tinted by its sign.
   With `values` a diagram prints its peak in its box and its two end values under it. */
const stations = Array.from({ length: 34 }, (_, i) => (6 * i) / 33)
const diagrams = [
  { id: 'n', label: 'N', unit: 'kN', points: stations.map((x) => ({ x, y: -20.4 - 0.2 * x })) },
  { id: 'v', label: 'V', unit: 'kN', points: stations.map((x) => ({ x, y: 17.6 + 0.13 * x })) },
  { id: 'm', label: 'M', unit: 'kN·m', points: stations.map((x) => ({ x, y: -21 + 7.5 * x + 0.2528 * x * x })) },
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
      <span class="g-variant">A playhead to seek: press, drag, or the arrow keys, Home and End</span>
      <LinePlot
        v-model:playhead="step"
        :series="path"
        :x="{ label: 'Displacement', unit: 'mm' }"
        :y="{ label: 'Load factor' }"
        :height="200"
        :format="(v: number) => String(Number(v.toPrecision(3)))"
      />
    </div>
    <code class="g-ex-state">playhead = {{ step }}</code>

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

    <div class="g-field" data-g-line-plot-values>
      <span class="g-variant">values: both ends and the peak printed, read without hover</span>
      <LinePlot
        :series="moment"
        :x="{ label: 'Station', unit: 'm' }"
        :y="{ label: 'Moment', unit: 'kN·m' }"
        :height="200"
        values
      />
    </div>

    <div class="g-field" data-g-line-plot-diagram>
      <span class="g-variant">variant diagram: a member's N, V and M, compact, the area tinted by sign; with values, the peak in the box and the end values under it</span>
      <div class="g-diagrams">
        <LinePlot
          v-for="d in diagrams"
          :key="d.id"
          variant="diagram"
          :series="[d]"
          :x="{ label: 'Station', unit: 'm' }"
          :y="{ label: d.label, unit: d.unit }"
          values
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The diagrams stand in a column as wide as an inspector's. */
.g-diagrams {
  display: grid;
  gap: 12px;
  width: 308px;
  max-width: 100%;
}
</style>
