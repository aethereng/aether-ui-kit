<script setup lang="ts">
import { nextTick } from 'vue'

/* A boolean toggle, rendered as a slim switch, or as a pill with `variant="pill"`.
 *
 * WHY THIS EXISTS AS A COMPONENT. The kit already drew this switch; but only under
 * `.aether-property-editor__field input[type='checkbox']`, so the appearance existed solely inside
 * a form. A consumer with one standalone toggle had no way to reach it and kept a framework
 * dependency for the shape. That is a packaging failure: the styling moved
 * here, and PropertyEditor now renders this instead of a raw input.
 *
 * DELIBERATELY BARE: one <input>, no wrapper, no label. Label association is the caller's, exactly
 * as it already is inside PropertyEditor (`<label for>` + id). A self-labelling wrapper would nest
 * a <label> inside the form's own <label>, which is invalid, and would change the DOM that a
 * consumer's overrides are written against. `id`, `aria-label` and friends fall through. */

const props = defineProps<{
  modelValue: boolean
  disabled?: boolean
  /** The state is shown and cannot be changed here: a press or Space moves nothing, the switch keeps its focus, and a
   *  reader is told it is read-only. Drawn as a read-only field is (below). */
  readonly?: boolean
  /** How the switch is drawn. `slim`, the default: a thin track and knob in a room 38 px wide and 24 px tall, which a
   *  press anywhere in toggles. `pill`: the full track and knob, 38 by 22 px. */
  variant?: 'pill' | 'slim'
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

/* The browser flips the input before `change` fires, and `:checked` is patched only when modelValue
 * moves. A parent that refuses, or answers with the value it already held, moves nothing, so the
 * input would stay drawn on the state the parent declined. After the parent has had its turn the
 * input is set back to the prop; a parent that accepted has already moved it there. Setting
 * `checked` does not touch focus. */
function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  emit('update:modelValue', input.checked)
  nextTick(() => {
    input.checked = props.modelValue
  })
}

/* A read-only switch cancels the click, which a press and Space both are: the browser then leaves `checked` where it was
 * and fires no `change`. */
function onClick(e: MouseEvent) {
  if (props.readonly) e.preventDefault()
}
</script>

<template>
  <input
    type="checkbox"
    :class="['aether-switch', { 'aether-switch--readonly': readonly, 'aether-switch--slim': variant !== 'pill' }]"
    :checked="modelValue"
    :disabled="disabled"
    :aria-readonly="readonly || undefined"
    @click="onClick"
    @change="onChange"
  />
</template>

<style scoped>
.aether-switch {
  /* The kit ships no global reset -- it must not impose one on a host -- so every component that
     sets an explicit width states its own box model. */
  box-sizing: border-box;
  padding: 0;
  border: 0;
  appearance: none;
  -webkit-appearance: none;
  width: 38px;
  height: 22px;
  margin: 0;
  border-radius: 11px;
  background: var(--aether-line-strong);
  /* No text, so this is the knob's colour: the press tint (ui-kit.css) is drawn in it. */
  color: var(--aether-surface);
  position: relative;
  cursor: pointer;
  flex: none;
  transition: background 0.15s;
}
.aether-switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--aether-surface);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  transition: transform 0.15s;
}
.aether-switch:checked {
  background: var(--aether-cool);
}
/* The knob crosses the track to the far inset: the track's width less the knob and both insets, the same in the slim
   look below. */
.aether-switch:checked::after {
  transform: translateX(16px);
}
/* SLIM, the default: a thinner track and knob in a room as wide as the pill's and 24px tall, the least target a pointer is
   given (WCAG 2.5.8). The box is the drawn track and its margin makes up that room. The ::before reaches over the
   margin, so a press anywhere in the room lands on the input. */
.aether-switch--slim {
  width: 32px;
  height: 16px;
  margin: 4px 3px;
  border-radius: 8px;
}
.aether-switch--slim::before {
  content: '';
  position: absolute;
  inset: -4px -3px;
}
.aether-switch--slim::after {
  width: 12px;
  height: 12px;
}
.aether-switch:disabled {
  cursor: default;
  opacity: 0.55;
}
/* READ-ONLY: drawn as a read-only field is, undimmed: the track on the fields' ground (--aether-field-ground, the
   surface by default) with its edge in --aether-field-readonly-edge, and the knob flat, in the soft ink off and the cool on, at the place the state puts it.
   The edge takes the track's outer pixel, so the knob moves 1px in to sit where it sits on a filled track. No press
   tint (global.css). */
.aether-switch--readonly,
.aether-switch--readonly:checked {
  border: 1px solid var(--aether-field-readonly-edge);
  background: var(--aether-field-ground);
  cursor: default;
}
/* A slim switch's target is placed from inside the edge, so it reaches one pixel further to stay the same size. */
.aether-switch--slim.aether-switch--readonly::before {
  inset: -5px -4px;
}
.aether-switch--readonly::after {
  top: 1px;
  left: 1px;
  background: var(--aether-ink-soft);
  box-shadow: none;
}
.aether-switch--readonly:checked::after {
  background: var(--aether-cool);
}

/* The kit's focus ring, which this control never had. ui-kit.css declares one ring "for every
   control the kit ships" and lists Button, Chip, RadioGroup, the enum buttons and SearchField's clear:
   the switch was missed, so keyboard focus fell through to the user agent's own ring. That is the
   off-palette blue leak the whole block exists to stop. Same 2px cool ring, offset outward: this
   is a standalone control with nothing clipping it. */
.aether-switch:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}

/* NO coarse-pointer floor here. ui-kit.css's touch block names this control in its "not fixed here,
   deliberately" list: the knob's size, inset and travel are each tuned to the track, so a min-height
   floor rewrites the track and leaves the knob behind. Reaching the touch target needs a padded
   wrapper around the switch, not a rule on it. */
</style>
