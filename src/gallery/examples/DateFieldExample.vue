<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import DateField from '@aether/ui-kit/controls/date-field'

/* `YYYY-MM-DD` or '': the native input's own value format, kept rather than invented so a caller
   can hand it straight to a date input, a JSON payload or `new Date()` without a conversion step. */
const start = ref('2026-08-17')
const end = ref('')
</script>

<template>
  <div class="g-ex g-ex--full g-df">
    <div class="g-field">
      <label class="g-variant" for="df-start">Start</label>
      <DateField id="df-start" v-model="start" />
    </div>

    <div class="g-field">
      <label class="g-variant" for="df-end">End (empty until picked)</label>
      <DateField id="df-end" v-model="end" />
    </div>

    <code class="g-ex-state">start = {{ start || '(empty)' }} · end = {{ end || '(empty)' }}</code>
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-df {
  max-width: 260px;
}
</style>
