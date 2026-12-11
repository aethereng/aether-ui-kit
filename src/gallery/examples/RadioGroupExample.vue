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

/* DOTS, for options in an order: a dot per page, each page's name its dot's accessible name.
   `wrap: false` stops the arrows at the first and the last page. */
const page = ref('inputs')
const pages: RadioOption[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'inputs', label: 'Inputs' },
  { value: 'method', label: 'Method' },
  { value: 'results', label: 'Results' },
  { value: 'summary', label: 'Summary' },
]

/* A GRID, for options with places: a section's nine points, top row first, each with a hint. The
   arrows keep this order, row after row. */
const point = ref<string | null>('5')
const PLACES = ['top left', 'top centre', 'top right', 'mid-depth left', 'centre', 'mid-depth right', 'bottom left', 'bottom centre', 'bottom right']
const points: RadioOption[] = ['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((v, i) => ({ value: v, label: v, hint: PLACES[i] }))

/* TILES, for a choice whose options each want a second line: a unit system, and the units it holds. */
const units = ref('si')
const standing = ref('shortlist')
const standings = [
  { value: 'promote', label: 'Promote', tone: 'info' as const },
  { value: 'shortlist', label: 'Shortlist', tone: 'warning' as const },
  { value: 'reject', label: 'Reject', tone: 'danger' as const },
  { value: 'park', label: 'Park' },
]
const systems: RadioOption[] = [
  { value: 'si', label: 'SI', line: 'kN, m' },
  { value: 'us', label: 'US', line: 'kip, ft' },
]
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

    <div class="g-field">
      <span class="g-variant">Page: dots, no wrap</span>
      <RadioGroup v-model="page" variant="dots" :wrap="false" :options="pages" aria-label="Page" />
    </div>

    <div class="g-field">
      <span class="g-variant">Dots, disabled</span>
      <RadioGroup
        model-value="inputs"
        variant="dots"
        :options="pages.map((p) => ({ ...p, disabled: true }))"
        aria-label="Page, disabled"
      />
    </div>

    <div class="g-field">
      <span class="g-variant">Point: three columns, a hint per option</span>
      <RadioGroup v-model="point" :options="points" :columns="3" aria-label="Cardinal point" class="g-rg-grid" />
    </div>

    <div class="g-field">
      <span id="g-rg-units" class="g-variant">Units: tiles, a line under each title</span>
      <RadioGroup v-model="units" variant="tiles" :options="systems" aria-labelledby="g-rg-units" class="g-rg-tiles" />
    </div>

    <div class="g-field">
      <span id="g-rg-standing" class="g-variant">Standing: each option in its tone when chosen</span>
      <RadioGroup v-model="standing" :options="standings" aria-labelledby="g-rg-standing" />
    </div>

    <code class="g-ex-state">smoothing = {{ smoothing }} · source = {{ source }} · page = {{ page }} · point = {{ point }} · units = {{ units }}</code>
  </div>
</template>

<style scoped>
.g-rg-grid {
  width: 132px;
}
.g-rg-tiles {
  max-width: 360px;
}
.g-rg-swap {
  font-size: 12px;
  color: var(--aether-faint);
}
</style>
