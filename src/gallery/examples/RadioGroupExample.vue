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

/* TILES WITH DRAWINGS, for a choice between shapes: the `drawing` slot draws each in the theme's ink, with the
   load in the warm accent. */
const shape = ref('frame')
const shapes: RadioOption[] = [
  { value: 'empty', label: 'Empty' },
  { value: 'beam', label: 'Beam' },
  { value: 'frame', label: 'Frame' },
  { value: 'slab', label: 'Slab' },
  { value: 'solid', label: 'Solid' },
]
/* COMPACT TILES, for the same kind of choice in a narrow panel: each kind of section an icon alone on a 24 by 24 grid,
   seven in one row, each named by its label and its tooltip. */
const kind = ref('i')
const kinds: RadioOption[] = [
  { value: 'i', label: 'I section', icon: 'M5 4h14v3h-5.5v10H19v3H5v-3h5.5V7H5z' },
  { value: 'rect', label: 'Rectangle', icon: 'M8 3h8v18H8z' },
  { value: 'circle', label: 'Circle', icon: 'M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z' },
  { value: 'chs', label: 'Circular hollow', icon: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zm0 3a6 6 0 1 0 0 12a6 6 0 1 0 0-12z' },
  { value: 'rhs', label: 'Rectangular hollow', icon: 'M6 3h12v18H6zm3 3v12h6V6z' },
  { value: 'u', label: 'Channel', icon: 'M6 3h12v3H9v12h9v3H6z' },
  { value: 'c', label: 'Lipped channel', icon: 'M6 3h12v6h-3V6H9v12h6v-3h3v6H6z' },
]
const SHAPES: Record<string, { d: string; look?: 'load' | 'dashed' }[]> = {
  empty: [{ d: 'M11 6h26a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z', look: 'dashed' }, { d: 'M24 13v10M19 18h10' }],
  beam: [{ d: 'M6 21h36M9 22l-3 5h6zM39 22l-3 5h6z' }, { d: 'M24 7v9M21 13l3 3 3-3', look: 'load' }],
  frame: [{ d: 'M12 31V10h24v21M9 31h6M33 31h6' }, { d: 'M24 2v6M21.5 5.5 24 8l2.5-2.5', look: 'load' }],
  slab: [{ d: 'M4 22l13-9h27l-13 9zM4 22v3h27v-3M31 25l13-9v-3' }],
  solid: [{ d: 'M8 14l8-6h24v16l-8 6H8zM8 14h24v16M32 14l8-6' }],
}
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
      <span id="g-rg-shape" class="g-variant">Start from: tiles with a drawing above each label</span>
      <RadioGroup v-model="shape" variant="tiles" :options="shapes" aria-labelledby="g-rg-shape" class="g-rg-shapes">
        <template #drawing="{ option }">
          <svg class="g-rg-drawing" viewBox="0 0 48 36" width="48" height="36">
            <path v-for="p in SHAPES[option.value]" :key="p.d" :d="p.d" :class="p.look && `g-rg-drawing--${p.look}`" />
          </svg>
        </template>
      </RadioGroup>
    </div>

    <div class="g-field">
      <span id="g-rg-kind" class="g-variant">Section: compact tiles, an icon each, named in its tooltip</span>
      <RadioGroup v-model="kind" variant="tiles" size="compact" :options="kinds" aria-labelledby="g-rg-kind" />
    </div>

    <div class="g-field">
      <span id="g-rg-standing" class="g-variant">Standing: each option in its tone when chosen</span>
      <RadioGroup v-model="standing" :options="standings" aria-labelledby="g-rg-standing" />
    </div>

    <code class="g-ex-state">smoothing = {{ smoothing }} · source = {{ source }} · page = {{ page }} · point = {{ point }} · units = {{ units }} · shape = {{ shape }} · kind = {{ kind }}</code>
  </div>
</template>

<style scoped>
.g-rg-grid {
  width: 132px;
}
.g-rg-tiles {
  max-width: 360px;
}
.g-rg-shapes {
  max-width: 480px;
}
.g-rg-drawing {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.g-rg-drawing--load {
  stroke: var(--aether-warm);
}
.g-rg-drawing--dashed {
  stroke: var(--aether-faint);
  stroke-dasharray: 3 3;
}
.g-rg-swap {
  font-size: 12px;
  color: var(--aether-faint);
}
</style>
