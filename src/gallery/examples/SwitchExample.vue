<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Switch from '@aether/ui-kit/controls/switch'

const gravity = ref(true)
const samples = ref(false)
const locked = ref(true)

/* A count beside the name, which is what a layer panel wants and what a schema-driven form has
   nowhere to put. Standalone, the label is ordinary markup and the caller decides its shape. */
const sampleCount = 4812

const variants = ['slim', 'pill'] as const
const picks = ref({ slim: false, pill: false })
</script>

<template>
  <div class="g-ex g-sw">
    <!-- The switch is one bare input and owns no label. Association is the caller's, exactly as
         it is inside PropertyEditor; this lets a label carry whatever the surface needs. -->
    <div class="g-ex-row">
      <Switch id="sw-gravity" v-model="gravity" />
      <label for="sw-gravity">Gravity</label>
    </div>

    <div class="g-ex-row">
      <Switch id="sw-samples" v-model="samples" />
      <label for="sw-samples">Raw samples <span class="g-sw-n">{{ sampleCount }}</span></label>
    </div>

    <div class="g-ex-row">
      <Switch id="sw-locked" v-model="locked" disabled />
      <label for="sw-locked">Locked while the run is active</label>
    </div>

    <!-- `slim`, the default, draws a thin track and knob in a room 38px wide and 24px tall; `variant="pill"` draws the
         full 38 by 22px track. -->
    <span class="g-variant">variant: slim (default), pill; each off, on, disabled</span>
    <div v-for="v in variants" :key="v" class="g-ex-row g-sw-variant">
      <Switch v-model="picks[v]" :variant="v" :aria-label="`${v}, off`" />
      <Switch :model-value="true" :variant="v" :aria-label="`${v}, on`" />
      <Switch :model-value="true" disabled :variant="v" :aria-label="`${v}, disabled`" />
      <span class="g-sw-n">{{ v }}</span>
    </div>

    <code class="g-ex-state">gravity = {{ gravity }} · raw samples = {{ samples }}</code>
  </div>
</template>

<style scoped>
.g-sw label {
  font-size: 13px;
  font-weight: 500;
  color: var(--aether-ink);
}
.g-sw-n {
  margin-left: 4px;
  font-size: 12px;
  color: var(--aether-ink-soft);
}
.g-sw-variant {
  gap: 14px;
}
</style>
