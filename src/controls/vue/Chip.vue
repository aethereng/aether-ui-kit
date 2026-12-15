<script setup lang="ts" generic="V extends string = string">
/* Thin Vue wrapper over the framework-free Chip core. A toggle chip with an
 * optional count and color dot. Supports single-active or a Set of active
 * values (multi-select filters). Active state + emit are mechanical; the
 * caller supplies labels, counts and dot colors (domain semantics). */
import type { ChipOption, ChipProps } from '../core/types'
import { isChipActive } from '../core'
import { OptionHint } from './optionHint'

/* Props come from the EXPORTED ChipProps rather than an inline literal, so the public type and what
   this accepts cannot diverge. They had: `variant` was declared here and never reached ChipProps,
   which index.ts points consumers at: the same defect, on the same prop, that the joined RadioGroup was once fixed for. */
const props = withDefaults(defineProps<ChipProps<V>>(), {
  modelValue: undefined,
  variant: 'pill',
  ariaLabel: undefined,
  hintPlacement: 'top',
  command: false,
  countFirst: false,
})

/** On, for a toggle chip; a command chip is never on. */
const isOn = (opt: ChipOption<V>) => !props.command && props.modelValue !== undefined && isChipActive(opt.value, props.modelValue)
/* A disabled chip with a hint keeps its tab stop, so keyboard focus still opens the hint that says why it is disabled;
   it says it is disabled with aria-disabled and the press is refused below. One without a hint is a disabled button. */
const focusableDisabled = (opt: ChipOption<V>) => !!opt.disabled && !!opt.hint
/* An option's tone is drawn by pointing the selection tokens at it, on that chip alone, as RadioGroup does. An option's
   own colour takes the words and, where no tone is set, the selection edge, so a chip on is edged in its colour. */
function toneStyle(opt: ChipOption<V>): Record<string, string> | undefined {
  const tone = opt.tone ? { '--aether-selected': `var(--aether-tone-${opt.tone})`, '--aether-selected-wash': `var(--aether-tone-${opt.tone}-wash)` } : undefined
  return opt.color ? { '--aether-selected': opt.color, ...tone, color: opt.color } : tone
}

/* `aria-pressed` on each chip, and it is not decoration: the on-state was carried by `class="on"`
 * alone, so a chip group was visibly a set of toggles and audibly a row of plain buttons -- a
 * screen reader read the labels and never said which were on. The same defect RadioGroup was fixed
 * for, where the note reads "class=\"on\" is invisible to assistive tech".
 *
 * `pressed` rather than `checked` or `selected` because a chip is a TOGGLE BUTTON: several can be
 * on at once (`modelValue` is a Set), and each is independently on or off. aria-checked belongs to
 * radio/checkbox roles, and this group deliberately has neither -- it is buttons. */
const emit = defineEmits<{
  toggle: [value: V]
}>()

function click(opt: ChipOption<V>) {
  if (opt.disabled) return
  emit('toggle', opt.value)
}
</script>

<template>
  <div :class="['aether-chips', 'aether-chips--' + variant]" :aria-label="ariaLabel">
    <!-- A chip with a hint stands in the kit's Tooltip; one without stands alone (optionHint.ts). -->
    <OptionHint v-for="opt in options" :key="opt.value" :text="opt.hint" :placement="hintPlacement">
      <button
        type="button"
        :disabled="opt.disabled && !focusableDisabled(opt)"
        :aria-disabled="focusableDisabled(opt) ? 'true' : undefined"
        :title="opt.title"
        :aria-pressed="command || opt.controls ? undefined : isOn(opt)"
        :aria-controls="opt.controls"
        :aria-expanded="opt.controls ? (opt.expanded ?? isOn(opt)) : undefined"
        :class="[
          'aether-chip',
          'aether-chip--' + variant,
          { on: isOn(opt), muted: !!opt.muted },
        ]"
        :data-tone="opt.tone"
        :data-value="opt.value"
        :style="toneStyle(opt)"
        @click="click(opt)"
      >
        <span v-if="opt.swatch" class="sw" :style="opt.swatch"></span>
        <span v-else-if="opt.dotColor" class="dot" :style="{ background: opt.dotColor }"></span>
        <!-- A space between the count and the label, so the chip's text reads "1 joint". The chip draws the gap between
             them; a space alone between two items of a flex box draws nothing. -->
        <template v-if="countFirst && opt.count !== undefined"><span class="n">{{ opt.count.toLocaleString() }}</span>{{ ' ' }}</template>
        <span>{{ opt.label }}</span>
        <template v-if="!countFirst && opt.count !== undefined">{{ ' ' }}<span class="n">{{ opt.count }}</span></template>
      </button>
    </OptionHint>
  </div>
</template>
