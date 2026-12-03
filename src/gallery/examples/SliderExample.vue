<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Slider from '@aether/ui-kit/controls/slider'
import type { SliderTick } from '@aether/ui-kit/controls/core'

const opacity = ref(0.65)

/* A slider position is not always the value it shows. This one is 0–100 and maps through a
   logarithmic zoom, printed with the precision that matters at each magnitude; this is what
   `format` is for. Without it the read-out could only print "50", the wrong quantity entirely. */
const zoom = ref(50)
const factor = (pos: number) => 0.05 * Math.pow(10, pos / 33)
const zoomLabel = (pos: number) => {
  const f = factor(pos)
  return f < 1 ? `×${f.toFixed(2)}` : f < 10 ? `×${f.toFixed(1)}` : `×${Math.round(f)}`
}
/* ×1 lands at position 43 on this curve (not the middle), and nothing about the track says so.
   That is the case for `ticks`: on a non-linear scale the meaningful value sits somewhere
   arbitrary, and a mark is what puts it back within reach. */
const zoomTicks: SliderTick[] = [{ value: 43, label: '×1' }]

/* A SET OF VALUES, unevenly spaced: one member per step of the thumb, and a number box beside it
   that takes the same set. `inputId` lets the label outside name the range, and the box with it. */
const size = ref(10)
const sizes = [6, 8, 10, 12, 16, 20, 25, 32]
</script>

<template>
  <div class="g-ex g-ex--full g-sl">
    <label class="g-field"><span class="g-variant">Opacity: the stored value, shown as a percentage</span>
      <Slider
        v-model="opacity"
        :min="0"
        :max="1"
        :step="0.01"
        :format="(v) => String(Math.round(v * 100))"
        suffix="%"
      />
    </label>

    <label class="g-field"><span class="g-variant">Zoom: a mapped value, with a tick at ×1</span>
      <Slider v-model="zoom" :min="0" :max="100" :step="1" :format="zoomLabel" :ticks="zoomTicks" />
    </label>

    <div class="g-field">
      <label class="g-variant" for="g-sl-size">Bar size: a set of values, with a box</label>
      <Slider v-model="size" :values="sizes" box suffix="mm" input-id="g-sl-size" />
    </div>

    <code class="g-ex-state">opacity = {{ opacity }} · zoom = {{ zoom }} → {{ zoomLabel(zoom) }} · size = {{ size }}</code>
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-sl {
  max-width: 340px;
}
</style>
