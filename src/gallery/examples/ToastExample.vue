<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Toast from '@aether/ui-kit/controls/toast'
import Button from '@aether/ui-kit/controls/button'

/* Controlled, like the rest of the kit: the caller owns the message. A non-empty string shows the
   toast; the component clears it by emitting an update, so this ref stays the single source of
   truth; this also means a host can dismiss early by setting ''. */
const toast = ref('')

/* Not a queue. A second message while one is up replaces it and restarts the timer, which is what
   you want for "Copied" / "Queued" / "Saved". Click the buttons in quick succession to see it. */
function say(msg: string) {
  toast.value = msg
}

/* With an action: the change is made at once and the toast offers to take it back. It stays while the pointer is on it
   or the focus is in it, and a press emits `action` and clears it. */
const section = ref('HE 220 A')
const changed = ref('')
const previous = ref('')
function change() {
  previous.value = section.value
  section.value = section.value === 'HE 220 A' ? 'HE 240 A' : 'HE 220 A'
  changed.value = `Section of beam: ${previous.value} → ${section.value}`
}
function undo() {
  section.value = previous.value
}
</script>

<template>
  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">clears itself after 1.7 s; a new message replaces it</span>
    <div class="g-ex-row">
      <Button label="Copied" @click="say('Copied to clipboard')" />
      <Button label="Saved" @click="say('Saved')" />
    </div>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">dismiss early: set it to ''</span>
    <Button label="Dismiss now" tone="danger" :disabled="!toast" @click="toast = ''" />
  </div>

  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">with an action: Undo, held while hovered or focused</span>
    <div class="g-ex-row">
      <Button label="Change the section" @click="change" />
      <span>section = {{ section }}</span>
    </div>
  </div>

  <!-- Fixed bottom-centre and pointer-events:none, so it never blocks what is under it. -->
  <Toast v-model="toast" />
  <!-- With an action it is a card that takes clicks on itself alone. The icon is the caller's own SVG. -->
  <Toast v-model="changed" action="Undo" @action="undo">
    <template #icon>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5.5 3 2.5 6l3 3" />
        <path d="M2.5 6h7a3.5 3.5 0 0 1 0 7h-3" />
      </svg>
    </template>
  </Toast>

  <code class="g-ex-state">
    modelValue = {{ toast ? '"' + toast + '"' : "'' (hidden)" }}
  </code>
</template>
