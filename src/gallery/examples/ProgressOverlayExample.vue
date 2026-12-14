<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { onBeforeUnmount, ref } from 'vue'
import ProgressOverlay from '@aether/ui-kit/controls/progress-overlay'
import Spinner from '@aether/ui-kit/controls/spinner'
import Button from '@aether/ui-kit/controls/button'

/* `open` is the raw flag, true for as long as the work runs. The card decides when to show from it:
   it skips work that ends inside its delay, and once shown it stays long enough to read. */
const open = ref(false)
const progress = ref<number | null>(null)
const timeLeft = ref<string | undefined>(undefined)
let timer: ReturnType<typeof setInterval> | undefined

function stop() {
  clearInterval(timer)
  open.value = false
  progress.value = null
  timeLeft.value = undefined
}

/* Stands in for the app's own work. With no measure of how far along it is, `progress` stays null and
   the bar sweeps; a bar only fills where the work can report a fraction. Work that knows how long it
   has left says so in its own words, and the card sets them beside the bar. */
function run(ms: number, measured: boolean, timed = false) {
  stop()
  open.value = true
  progress.value = measured ? 0 : null
  const start = Date.now()
  const tick = () => {
    const elapsed = Date.now() - start
    if (elapsed >= ms) return stop()
    if (measured) progress.value = elapsed / ms
    if (timed) timeLeft.value = `about ${Math.ceil((ms - elapsed) / 1000)} s left`
  }
  tick()
  timer = setInterval(tick, 100)
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="g-ex g-ex--tile">
    <span class="g-variant">work that cannot say how far along it is</span>
    <Button label="Run 3 s" tone="primary" @click="run(3000, false)" />
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">work that reports a fraction</span>
    <Button label="Run 3 s" tone="primary" @click="run(3000, true)" />
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">work inside the delay: the card never shows</span>
    <Button label="Run 0.1 s" @click="run(100, false)" />
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">work that knows how long it has left</span>
    <Button label="Run 6 s" tone="primary" @click="run(6000, true, true)" />
  </div>

  <!-- Not a modal: Tab still reaches the page behind it, and an app that must block its page makes
       its own content inert. The mark takes one decorative figure, here the kit's own Spinner. -->
  <ProgressOverlay
    :open="open"
    :progress="progress"
    :time-left="timeLeft"
    label="Reading"
    subject="survey.csv"
    :detail="progress === null ? 'Checking every row' : `${Math.round(progress * 100)}% of the rows checked`"
    stoppable
    @stop="stop"
  >
    <template #mark><Spinner :size="28" /></template>
  </ProgressOverlay>

  <code class="g-ex-state">open = {{ open }}, progress = {{ progress === null ? 'null (the bar sweeps)' : progress.toFixed(2) }}</code>

  <!-- cover="container": over one pane, here a 3D view, which sets position: relative; the page beside it stays as it is. -->
  <div class="g-ex g-ex--full">
    <span class="g-variant">over one pane: cover="container"</span>
    <div class="g-pane">
      <span class="g-pane__name">3D view</span>
      <ProgressOverlay :open="true" cover="container" label="Building the view" subject="tower.json" :progress="0.4" time-left="about 2 min left" />
    </div>
  </div>
</template>

<style scoped>
.g-pane {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: 280px;
  overflow: hidden;
  border: 1px solid var(--aether-line);
  border-radius: var(--aether-radius-surface);
  background: var(--aether-panel);
}
.g-pane__name {
  position: absolute;
  top: 10px;
  left: 12px;
}
</style>
