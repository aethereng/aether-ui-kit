<script setup lang="ts" generic="I extends string = string">
/* Steps in order, one at a time: Back, a dot per step, "n of N", Next.
 *
 * BUILT ON TWO PARTS, AND DRAWING NOTHING THEY DRAW. The dots are a RadioGroup with
 * `variant="dots"`: one tab stop, arrows that select, a step's label as its dot's accessible name.
 * Back and Next are Buttons. What this part adds is the order between them: Back is disabled on the
 * first step and Next on the last, the dots' arrows stop at the ends (`wrap` false), and the count
 * says where the step is.
 *
 * ONE EMIT, as RadioGroup: v-model is the contract. Back, Next and a dot each ask for a step, and
 * the parent decides; nothing here moves on its own.
 *
 * NO KEYS OUTSIDE ITS OWN FOCUS. A page of steps often wants an arrow key anywhere on the page to
 * turn the step, but only the app knows when a field, a slider or a drawing has the key instead, so
 * the page's keys stay the app's. The arrows here are RadioGroup's, on the dots.
 *
 * WHAT GIVES WAY IN A NARROW HOLDER is the dots: they wrap onto further lines inside their own cell,
 * and Back, the count and Next keep their size on one line. Every step stays one press away. */
import { computed, nextTick, useTemplateRef } from 'vue'
import Button from './Button.vue'
import RadioGroup from './RadioGroup.vue'
import type { RadioOption, StepControlProps } from '../core/types'

const props = withDefaults(defineProps<StepControlProps<I>>(), {
  countLabel: (n: number, total: number) => `${n} of ${total}`,
  disabled: false,
  seen: () => [],
  nextPrimary: false,
  dots: 'round',
  layout: 'row',
})

const emit = defineEmits<{ 'update:modelValue': [id: I] }>()

defineSlots<{
  /** The step itself, drawn between the dots and the buttons with `layout: 'apart'`. */
  default?: () => unknown
}>()

const root = useTemplateRef<HTMLElement>('root')
const back = useTemplateRef<{ $el: HTMLButtonElement }>('back')
const next = useTemplateRef<{ $el: HTMLButtonElement }>('next')

const at = computed(() => props.steps.findIndex((s) => s.id === props.modelValue))
// the seen mark and the bars are RadioGroup's to draw: this part passes them on and draws nothing
const seenIds = computed(() => new Set<string>(props.seen))
const options = computed<RadioOption<I>[]>(() =>
  props.steps.map((s) => ({ value: s.id, label: s.label, disabled: props.disabled, seen: seenIds.value.has(s.id) })),
)
const backOff = computed(() => props.disabled || at.value <= 0)
const nextOff = computed(() => props.disabled || at.value >= props.steps.length - 1)

/* A button that is disabled under the focus loses it to the page, so a keyboard user who pressed
   Next onto the last step would be put out of the control. Once the parent has answered, a press
   that left its own button disabled puts the focus on the chosen dot, the control's tab stop. */
function go(by: 1 | -1) {
  const to = props.steps[at.value + by]
  if (!to) return
  const pressed = (by < 0 ? back : next).value?.$el
  emit('update:modelValue', to.id)
  nextTick(() => {
    if (!pressed?.disabled) return
    const active = document.activeElement
    if (active !== pressed && active !== null && active !== document.body) return
    root.value?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus()
  })
}
</script>

<template>
  <div
    ref="root"
    class="aether-step-control"
    :class="[`aether-step-control--${layout}`, { 'aether-step-control--bars': dots === 'bars' }]"
  >
    <Button v-if="layout === 'row'" ref="back" :label="backLabel" :disabled="backOff" @click="go(-1)" />
    <RadioGroup
      class="aether-step-control__dots"
      :variant="dots === 'bars' ? 'bars' : 'dots'"
      :wrap="false"
      :options="options"
      :model-value="modelValue"
      :aria-label="ariaLabel"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <span class="aether-step-control__count" aria-live="polite">{{ countLabel(at + 1, steps.length) }}</span>
    <Button
      v-if="layout === 'row'"
      ref="next"
      :label="nextLabel"
      :tone="nextPrimary ? 'primary' : undefined"
      :disabled="nextOff"
      @click="go(1)"
    />
    <template v-else>
      <div v-if="$slots.default" class="aether-step-control__body"><slot /></div>
      <div class="aether-step-control__pager">
        <Button ref="back" :label="backLabel" :disabled="backOff" @click="go(-1)" />
        <Button
          ref="next"
          :label="nextLabel"
          :tone="nextPrimary ? 'primary' : undefined"
          :disabled="nextOff"
          @click="go(1)"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
/* One row: the buttons and the count keep their size and the dots take what is left, wrapping
   inside their own cell when they do not fit. box-sizing is stated because the kit ships no reset. */
.aether-step-control {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
}
.aether-step-control > .aether-button {
  flex: none;
  white-space: nowrap;
}
.aether-step-control__dots {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: center;
}
.aether-step-control__count {
  flex: none;
  white-space: nowrap;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--aether-ink-soft);
}

/* ---- apart ---- */
/* The dots and the count on top, the step under them, and Back and Next at the foot's two ends. Bars
   share the row's width, so a row of bars, and a control apart, fill their holder. */
.aether-step-control--bars,
.aether-step-control--apart {
  width: 100%;
}
.aether-step-control--apart {
  flex-wrap: wrap;
  row-gap: 12px;
}
.aether-step-control__body,
.aether-step-control__pager {
  flex: 1 0 100%;
  min-width: 0;
}
.aether-step-control__pager {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.aether-step-control__pager > .aether-button {
  flex: none;
  white-space: nowrap;
}
</style>
