<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import NumberField from '@aether/ui-kit/controls/number-field'

/* Type into the flow rate and watch the read-out below: nothing moves until Enter or leaving the
   box, and Escape puts the held number back. The live ratio takes each complete number as it is
   typed (`commit="typing"`), and "0." still does NOT become 0 there: that is why this is a separate
   component and not a `type` on TextField. */
const flow = ref(2.5)
const live = ref(0.5)
const ratio = ref(1.0)
const setpoint = ref<number | undefined>(65)

/* A SET OF VALUES, unevenly spaced: the arrows and the arrow keys go to the neighbouring size, and a
   number typed takes the nearest size when it is given. */
const size = ref(10)
const sizes = [6, 8, 10, 12, 16, 20, 25, 32]
</script>

<template>
  <div class="g-ex g-ex--full g-nf">
    <label class="g-field"><span class="g-variant">Flow rate</span>
      <NumberField v-model="flow" :min="0" :step="0.5" suffix="L/min" />
    </label>

    <label class="g-field"><span class="g-variant">Live ratio: commit="typing"</span>
      <NumberField v-model="live" :precision="2" commit="typing" />
    </label>

    <!-- `precision` derives the step when none is given: 2 → 0.01, so the spinner moves by a sane
         amount for the decimals expected. It does not round what is stored or shown. -->
    <label class="g-field"><span class="g-variant">Mixing ratio: precision 2</span>
      <NumberField v-model="ratio" :precision="2" />
    </label>

    <!-- Clearing it emits `undefined`, not 0: a caller has to tell "no value" from "zero", and
         only `validity.badInput` separates an empty field from a half-typed one. -->
    <label class="g-field"><span class="g-variant">Setpoint: clear this one</span>
      <NumberField v-model="setpoint" suffix="°C" placeholder="unset" />
    </label>

    <label class="g-field"><span class="g-variant">Disabled</span>
      <NumberField :model-value="65" suffix="°C" disabled />
    </label>

    <!-- Read-only: the number can be selected and copied, and typing, the wheel and the arrows leave it. -->
    <label class="g-field"><span class="g-variant">Read-only</span>
      <NumberField :model-value="210" suffix="kN" readonly />
    </label>

    <label class="g-field"><span class="g-variant">Bar size: one of a set</span>
      <NumberField v-model="size" :values="sizes" suffix="mm" />
    </label>

    <code class="g-ex-state">flow = {{ flow }} · live = {{ live }} · ratio = {{ ratio }} · setpoint = {{ setpoint === undefined ? 'undefined' : setpoint }} · size = {{ size }}</code>
  </div>
</template>

<style scoped>
/* A width only, on the fields: the read-out under them takes the example's whole width, so it does
   not wrap in a narrow column. The spacing is the gallery's one rule. */
.g-nf > .g-field {
  max-width: 340px;
}
</style>
