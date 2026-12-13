<script setup lang="ts">
/* A transient status pill: a short confirmation of something the user just did, which fades
 * itself out. Extracted after three surfaces shipped it byte-identically -- same fixed
 * bottom-centre pill, same fade+lift transition, same 1700ms dismissal, same one-string
 * payload. The tell was that the three hosts had already merged their CSS into a single
 * shared rule keyed off three different ids; only the four lines of timer logic stayed
 * copied, once per host.
 *
 * Controlled, like the rest of the kit: the caller owns the message. Passing a non-empty
 * string shows the toast; the component clears it by emitting an update, so the caller's
 * state stays the single source of truth and a host can dismiss early by setting ''.
 *
 * No queue, no notification centre. If a second message arrives while one is up it
 * replaces it and the timer restarts -- which is what all three hosts already did, and what
 * you want for "Copied", "Queued", "Saved".
 *
 * WITH AN ACTION ("Changed", then Undo) it is a card the pointer can reach: it takes clicks,
 * stays up longer, and does not clear while it is hovered or holds the focus, so the action
 * is not taken away from under the pointer or the keyboard. */
import { ref, watch, onBeforeUnmount } from 'vue'
import Button from './Button.vue'

const props = withDefaults(
  defineProps<{
    /** The message. Empty string = hidden. */
    modelValue: string
    /** The label of an action drawn after the message, such as Undo. A press emits `action` and clears the toast. */
    action?: string
  }>(),
  { action: undefined },
)

/** How long it stays up, in ms: a plain message, and one with an action, which needs the time to reach it. */
const DURATION = 1700
const DURATION_ACTION = 5000

const emit = defineEmits<{ 'update:modelValue': [value: string]; action: [] }>()

defineSlots<{
  /** The action's leading icon: the caller's own markup, drawn in the action button's #icon slot. */
  icon?: () => unknown
}>()

/* Rendered whenever there IS a message, but `on` (which drives opacity/transform) is set a
 * beat later so the CSS transition has two states to move between -- set both at once and the
 * element is simply born at its final opacity with no fade. */
const on = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
/* While the pointer is over the toast or the focus is inside it, the clock is stopped; it starts again, in full, once
 * neither holds it. */
let hovered = false
let focused = false

function arm() {
  clearTimeout(timer)
  if (hovered || focused) return
  timer = setTimeout(() => emit('update:modelValue', ''), props.action ? DURATION_ACTION : DURATION)
}

function hold(kind: 'hover' | 'focus', held: boolean) {
  if (kind === 'hover') hovered = held
  else focused = held
  if (props.modelValue) arm()
}

watch(
  () => props.modelValue,
  (msg) => {
    clearTimeout(timer)
    if (!msg) { on.value = false; hovered = false; focused = false; return }
    // re-trigger on first show and on a REPLACEMENT message
    on.value = false
    requestAnimationFrame(() => { if (props.modelValue) on.value = true })
    arm()
  },
  { immediate: true },
)

function act() {
  emit('action')
  emit('update:modelValue', '')
}

// a pending timer that fires after teardown would emit into a dead component
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <!-- aria-live so a screen reader announces it. A plain pill is never focusable and never
       intercepts a click, so it can sit over any surface safely; one with an action takes clicks
       on its own card alone. -->
  <div
    v-if="modelValue"
    class="aether-toast"
    :class="{ on, 'aether-toast--action': !!action }"
    role="status"
    aria-live="polite"
    @pointerenter="action && hold('hover', true)"
    @pointerleave="action && hold('hover', false)"
    @focusin="action && hold('focus', true)"
    @focusout="action && hold('focus', false)"
  >
    <template v-if="action">
      <span class="aether-toast__message">{{ modelValue }}</span>
      <Button class="aether-toast__action" :label="action" @click="act">
        <template v-if="$slots.icon" #icon><slot name="icon" /></template>
      </Button>
    </template>
    <template v-else>{{ modelValue }}</template>
  </div>
</template>
