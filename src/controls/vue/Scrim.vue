<script setup lang="ts">
/* A click-away layer behind a floating panel: a dimmed ground over the page that closes the panel
 * when pressed. It is a <button>, so the press has a name (`label`, which says what it closes) and
 * the keyboard reaches it as one more way out beside the panel's own close.
 *
 * NOT A MODAL. Nothing behind it is made inert and focus is not trapped: Tab still reaches the page
 * and the panel. A panel that must block its page is a Dialog, whose backdrop the browser draws.
 * Escape is the caller's to handle, since only the caller knows what else Escape closes.
 *
 * Rendered while the panel is open (the caller's v-if), so there is no `open` to keep in step.
 * Where it covers and what it stacks under are the caller's: `--aether-scrim-inset` (default 0, the
 * whole viewport) can leave a bar above it reachable, and `--aether-scrim-layer` (default auto)
 * puts it under the panel it serves. Its tint is `--aether-scrim`, which a theme sets beside its
 * palette. ui-kit.css holds its rules, as it does Button's. */
defineProps<{
  /** The accessible name: what a press closes, e.g. "Close the results panel". */
  label: string
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <button type="button" class="aether-scrim" :aria-label="label" @click="emit('close')" />
</template>
