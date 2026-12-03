<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import TextField from '@aether/ui-kit/controls/text-field'

const label = ref('Batch A-14')
const note = ref('')
const longNote = ref(
  [
    'Day 1: mixed at 65 °C.',
    'Day 2: held overnight.',
    'Day 3: first sample taken.',
    'Day 4: pH 6.8.',
    'Day 5: second sample taken.',
    'Day 6: filter changed.',
    'Day 7: pH 6.9.',
    'Day 8: third sample taken.',
    'Day 9: held for review.',
    'Day 10: released.',
  ].join('\n'),
)
</script>

<template>
  <div class="g-ex g-ex--full g-tf">
    <label class="g-field"><span class="g-variant">Sample label</span>
      <TextField v-model="label" placeholder="Untitled" />
    </label>

    <!-- `multiline` is a PROP, not a second component: a textarea types exactly like an input:
         same data, same commit-per-keystroke, same bordered box; and only its shape differs. -->
    <label class="g-field"><span class="g-variant">Note (multiline)</span>
      <TextField v-model="note" multiline :rows="2" placeholder="Anything worth recording…" />
    </label>

    <!-- autogrow: height tracks content instead of the fixed `rows` above, growing and
         shrinking live as it's typed; and resize switches off, since auto-grow already IS
         the resize. Seeded past its 8-row ceiling on purpose, so the demo shows the
         capped-and-scrolling state at rest, not just the open-ended growth. Try adding or
         deleting lines (including past the point where it starts scrolling instead of growing). -->
    <label class="g-field"><span class="g-variant">Note: autogrow (capped at 8 rows)</span>
      <TextField v-model="longNote" multiline autogrow placeholder="Grows as you type…" />
    </label>

    <label class="g-field"><span class="g-variant">Disabled</span>
      <TextField model-value="Locked while the run is active" disabled />
    </label>

    <code class="g-ex-state">{{ JSON.stringify({ label, note }) }} · long note: {{ longNote.split('\n').length }} lines</code>
  </div>
</template>

<style scoped>
/* A width only, on the fields: the read-out under them takes the example's whole width, so it does
   not wrap in a narrow column. The spacing is the gallery's one rule. */
.g-tf > .g-field {
  max-width: 340px;
}
</style>
