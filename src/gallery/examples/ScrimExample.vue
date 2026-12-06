<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import Scrim from '@aether/ui-kit/controls/scrim'
import Button from '@aether/ui-kit/controls/button'

/* The caller owns the panel and its open state. The scrim is rendered with the panel and asks to
   close it on a press; Escape is the caller's, here a listener while the panel is open. */
const open = ref(false)
const panel = ref<HTMLElement | null>(null)
let opener: HTMLElement | null = null

function show() {
  // Button emits no event, so the opener is the focused element: the button just pressed.
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  open.value = true
}
function close() {
  open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

watch(open, async (now) => {
  if (now) {
    document.addEventListener('keydown', onKey)
    await nextTick()
    panel.value?.focus()
  } else {
    document.removeEventListener('keydown', onKey)
    opener?.focus()
  }
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="g-ex g-ex--tile">
    <span class="g-variant">a floating panel with a click-away layer behind it</span>
    <Button label="Show the results panel" tone="primary" aria-controls="scrim-example-panel" :aria-expanded="open" @click="show" />
  </div>

  <!-- The scrim goes under the panel by its layer; a click on it, or Escape, closes the panel. -->
  <Scrim v-if="open" label="Close the results panel" class="scrim-example__scrim" @close="close" />
  <aside v-if="open" id="scrim-example-panel" ref="panel" class="scrim-example__panel" tabindex="-1" aria-label="Results">
    <h3>Results</h3>
    <p>The page behind stays reachable by Tab: the scrim dims it and closes this panel when pressed.</p>
    <Button label="Close" @click="close" />
  </aside>
</template>

<style scoped>
.scrim-example__scrim {
  --aether-scrim-layer: 2300;
}
.scrim-example__panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2301;
  /* A strip of the scrim stays beside the panel on a phone, wide enough for a finger to press. */
  width: min(360px, calc(100vw - 48px));
  padding: 16px;
  background: var(--aether-surface);
  color: var(--aether-ink);
  border-left: 1px solid var(--aether-line-strong);
  box-shadow: var(--aether-shadow);
}
.scrim-example__panel h3 {
  margin: 0 0 8px;
  font-size: 14px;
}
.scrim-example__panel p {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--aether-ink-soft);
}
</style>
