<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import Legend from '@aether/ui-kit/viz/legend'

/* The colour list the drawing itself colours from, so the bar and the drawing cannot disagree. */
const TERRAIN = '#2f6f6b 0%, #e5dfd2 50%, #a9591b 100%'
const NO_VALUE = '#a33b52'
</script>

<template>
  <div class="g-lg">
    <div class="g-field">
      <span class="g-variant">a ramp and its ticks</span>
      <Legend label="Elevation" unit="m" :stops="TERRAIN" :ticks="['0', '450', '900']" />
    </div>

    <div class="g-field">
      <span class="g-variant">a ramp, and values it cannot place</span>
      <Legend
        label="Rainfall"
        unit="mm"
        :stops="TERRAIN"
        :ticks="['0', '120']"
        :no-value-color="NO_VALUE"
        no-value-key="No reading at 3 stations"
      />
    </div>

    <!-- No ramp from 0 to 0. The sentence is the app's, in its own words and its own language. -->
    <div class="g-field">
      <span class="g-variant">state="zero"</span>
      <Legend label="Snowfall" unit="mm" state="zero" :stops="TERRAIN" note="No snow fell on this map." />
    </div>

    <div class="g-field">
      <span class="g-variant">state="nonfinite"</span>
      <Legend
        label="Humidity"
        unit="%"
        state="nonfinite"
        :stops="TERRAIN"
        :no-value-color="NO_VALUE"
        note="No humidity reading on this map is a number, so it has no range."
      />
    </div>

    <!-- Lines, not a ramp: each sample is drawn as LinePlot draws a line of that style. -->
    <div class="g-field">
      <span class="g-variant">rows, and no stops</span>
      <Legend
        label="Readings"
        :rows="[
          { label: 'Run 1', color: 'var(--aether-cool)', style: 'solid' },
          { label: 'Run 2', color: 'var(--aether-warm)', style: 'dashed' },
          { label: 'First guess', color: 'var(--aether-rose)', style: 'faint' },
        ]"
      />
    </div>
  </div>
</template>

<style scoped>
/* Columns only: the distance between the legends is the demo's own gap between examples. */
.g-lg {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: inherit;
  width: 100%;
}
</style>
