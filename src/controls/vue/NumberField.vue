<script setup lang="ts">
/* A number field, which is a different control from a text field rather than a `type` on one.
 *
 * WHY IT IS ITS OWN COMPONENT. Two reasons, both structural:
 *
 *   COMMIT SEMANTICS. A text field commits every keystroke. A number field that did would rewrite
 *   the model to 1 the moment you type "1.", and you could never reach 1.5. `coerceNumberInput`
 *   distinguishes mid-typing from genuinely cleared using `validity.badInput`, which is the only
 *   signal that tells them apart: an unparseable number input reports an EMPTY `.value`, so
 *   without it "1." and "" are indistinguishable.
 *
 *   DOM. The border lives on a WRAPPER with a borderless input inside, so the unit sits inside the
 *   box. Doing it the other way (a bordered input with a sibling span) reads as two controls and
 *   makes the unit look like a caption.
 *
 * The framework a consumer is migrating off has no separate number component, so its number fields
 * are text fields wearing `type="number"`. That conflation is the framework's, not the domain's,
 * and it is not worth copying in. */
import { nextTick } from 'vue'
import { coerceNumberInput, numberStep } from '../../property-editor/core/PropertyEditorEngine'

const props = withDefaults(
  defineProps<{
    modelValue: number | undefined
    min?: number
    max?: number
    step?: number
    /** Decimal places, used to derive `step` when `step` is not given: 2 -> 0.01. */
    precision?: number
    /** Rendered inside the box after the number. The kit renders a unit; it never knows one. */
    suffix?: string
    placeholder?: string
    disabled?: boolean
  }>(),
  {
    min: undefined,
    max: undefined,
    step: undefined,
    precision: undefined,
    suffix: undefined,
    placeholder: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: number | undefined] }>()

/* The input itself, which `shown` reads while the field draws. A plain variable: drawing would depend on
   a ref, so setting one at mount would draw the field a second time, over a box that may hold a refused
   number the user typed. */
let box: HTMLInputElement | null = null
function holdBox(el: unknown) {
  box = el instanceof HTMLInputElement ? el : null
}

/* WHAT THE BOX SHOWS: the text the user typed while it reads as the number the model holds, and that
 * number otherwise. Vue writes an input's `value` on every render as String() of what it is bound to,
 * and String() spells a number one way: -0 as "0", 1e1 as "10", 0.10 as "0.1". Bound to the number
 * itself, the box turned "-0" into "0" as soon as the parent took -0, and the "." and "5" typed after it
 * made 0.5 of what the user typed as -0.5. "Reads as" is the commit's own grammar, so the text kept is
 * one that would commit the held number; -0 and 0 are the same number to it. */
function shown(): string {
  if (props.modelValue === undefined) return ''
  const text = box?.value
  if (text !== undefined && !box?.validity.badInput) {
    const read = coerceNumberInput(text)
    if (read.commit && read.value === props.modelValue) return text
  }
  return String(props.modelValue)
}

/* Commits only on a COMPLETE number, or on a genuinely emptied field. An in-progress keystroke is
   left alone rather than written back. */
function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const result = coerceNumberInput(el.value, el.validity.badInput)
  if (result.commit) emit('update:modelValue', result.value)
}

/* ON COMMIT: ENTER, OR LEAVING THE FIELD. While the user types nothing moves under the caret, and an
 * unfinished "1." stays as typed. When the user commits, the box is set to what `shown` gives once the
 * parent has had its turn: a parent that accepted holds the number typed, so the text stays as typed;
 * one that refused, or answered with another value, leaves the box on a number the model does not hold,
 * and the box then draws the model's. A number left unfinished ("1.", "-") has no value to commit, so it
 * goes back to the model's too. */
function settle(el: HTMLInputElement) {
  nextTick(() => {
    const held = shown()
    if (el.value !== held || el.validity.badInput) el.value = held
  })
}
function onEnter(e: KeyboardEvent) {
  if (e.isComposing) return
  settle(e.target as HTMLInputElement)
}
function onBlur(e: FocusEvent) {
  settle(e.target as HTMLInputElement)
}
</script>

<template>
  <div class="aether-numberfield" :class="{ 'aether-numberfield--disabled': disabled }">
    <input
      :ref="holdBox"
      type="number"
      :value="shown()"
      :min="min"
      :max="max"
      :step="numberStep({ step: props.step, precision: props.precision })"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @keydown.enter="onEnter"
      @blur="onBlur"
    />
    <span v-if="suffix" class="aether-numberfield__suffix">{{ suffix }}</span>
  </div>
</template>

<style scoped>
.aether-numberfield {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
  background: var(--aether-surface);
  border: 1px solid var(--aether-line-strong);
  border-radius: 7px;
  padding: 7px 9px;
}
/* Focus lives on the WRAPPER, since the wrapper is the thing with the border. Styling the input's
   own :focus would decorate an element that no longer has a visible edge, and the field would give
   no focus feedback at all. */
.aether-numberfield:focus-within {
  border-color: var(--aether-ink-soft);
}
/* On the wrapper for the same reason as focus: the wrapper is the visible box, the input inside it
   has no edge. It had no disabled rule at all, so a disabled one looked live. The dimming is
   Switch's, Checkbox's, Slider's and RadioGroup's. */
.aether-numberfield--disabled {
  opacity: 0.55;
}
.aether-numberfield input[type='number'] {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
  font: inherit;
  font-size: 13.5px;
  color: var(--aether-ink);
  border: 0;
  background: transparent;
  padding: 0;
  border-radius: 0;
  accent-color: var(--aether-cool);
}
.aether-numberfield input[type='number']:focus {
  outline: none;
}
.aether-numberfield__suffix {
  flex: none;
  font-size: 12px;
  color: var(--aether-ink-soft);
  white-space: nowrap;
  /* the unit is not a value: never let it be selected instead of the number */
  user-select: none;
}
</style>
