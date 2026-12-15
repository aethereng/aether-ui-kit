<script setup lang="ts">
/* A number field, which is a different control from a text field.
 *
 * WHY IT IS ITS OWN COMPONENT. Two reasons, both structural:
 *
 *   COMMIT SEMANTICS. A text field commits every keystroke. A number field gives its number on
 *   Enter or on leaving the box, by default (`commit`). One that takes each number as it is typed
 *   (`commit="typing"`) gives only a COMPLETE one: giving 1 the moment you type "1." would rewrite
 *   the box, and you could never reach 1.5. `coerceNumberInput` distinguishes mid-typing from
 *   genuinely cleared using `validity.badInput`, which is the only signal that tells them apart: an
 *   unparseable number input reports an EMPTY `.value`, so without it "1." and "" are
 *   indistinguishable.
 *
 *   DOM. The border lives on a WRAPPER with a borderless input inside, so the unit sits inside the
 *   box. Doing it the other way (a bordered input with a sibling span) reads as two controls and
 *   makes the unit look like a caption.
 *
 * The framework a consumer is migrating off has no separate number component, so its number fields
 * are text fields wearing `type="number"`. That conflation is the framework's own, and it is not
 * worth copying in. */
import { computed, nextTick, onBeforeUnmount } from 'vue'
import { coerceNumberInput, numberStep } from '../../property-editor/core/PropertyEditorEngine'
import { holdsTyped, numberCommit } from '../core/numberCommit'
import { nearestIndex, neighbour, valueSet } from '../core/valueSet'
import { useInputAttrs } from './inputAttrs'

/* The input is the control, so `id`, every `aria-*` and the attributes only a form control reads go
   to it, and the rest to the wrapper; inputAttrs.ts names them. They all fell on the wrapper once,
   which left the input unnamed; `inputmode` fell there after that, where a phone does not read it, so
   it showed its full keyboard. */
defineOptions({ inheritAttrs: false })
const { inputAttrs, rootAttrs } = useInputAttrs()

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
    /** Shows a number that cannot be changed here: it takes no typing, the wheel and the arrow keys do
     *  not step it, and its arrows are drawn disabled. It still takes focus, so the number can be
     *  selected and copied, and a reader is told the field is read-only. */
    readonly?: boolean
    /** When the number typed is given. 'leave' (the default): on Enter or on leaving the box, once,
     *  and only when it differs from the number held. 'typing': each complete number as it is typed,
     *  for a parent that acts on the number before the box is left (a button the number enables, a
     *  result drawn while it is typed). */
    commit?: 'leave' | 'typing'
    /** The numbers the field takes, in place of `min`, `max` and `step`: the arrows and the arrow keys
     *  move to the neighbouring member, and a number typed takes the nearest member when it is
     *  given. Read as its finite members in ascending order, each once; spacing plays no part. */
    values?: readonly number[]
  }>(),
  {
    min: undefined,
    max: undefined,
    step: undefined,
    precision: undefined,
    suffix: undefined,
    placeholder: undefined,
    disabled: false,
    readonly: false,
    commit: 'leave',
    values: undefined,
  },
)

/* THE SET, when `values` gives one with any member. Its ends are the input's min and max, so the
   browser's own range check agrees with it, and `step` is "any" because the members need not sit on
   one step. An empty set is no set. */
const set = computed(() => (props.values ? valueSet(props.values) : []))
const inSet = computed(() => set.value.length > 0)
const lowest = computed(() => (inSet.value ? set.value[0] : props.min))
const highest = computed(() => (inSet.value ? set.value[set.value.length - 1] : props.max))
const stepAttr = computed(() => (inSet.value ? 'any' : numberStep({ step: props.step, precision: props.precision })))
/** The member nearest a number. */
const snap = (n: number): number => set.value[nearestIndex(set.value, n)]!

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
  return heldText()
}

/* The held number's own text. */
function heldText(): string {
  return props.modelValue === undefined ? '' : String(props.modelValue)
}

/* The box's reading of its own text: the grammar of a number input, a blank box as none. Over a set, a
   number reads as the member nearest it, so the commit gives a member. */
function readBox(text: string): number | null | undefined {
  const read = coerceNumberInput(text)
  if (!read.commit) return undefined
  if (read.value === undefined) return null
  return inSet.value ? snap(read.value) : read.value
}
const boxNow = (el: HTMLInputElement) => ({ text: el.value, shown: shown(), held: props.modelValue, bad: el.validity.badInput })

/* WHILE TYPING, with `commit="typing"` only: a COMPLETE number, or a genuinely emptied field, is given.
   An in-progress keystroke is left alone rather than written back. */
function onInput(e: Event) {
  if (props.commit !== 'typing') return
  const el = e.target as HTMLInputElement
  const result = coerceNumberInput(el.value, el.validity.badInput)
  if (!result.commit) return
  /* Over a set, a number typed is given now only when it is a member: snapping it here would write the
     member over the box while the user is still typing ("1" on the way to "12"). Any other waits for
     Enter or leaving the box, which gives the nearest member. */
  if (inSet.value && result.value !== undefined && !set.value.includes(result.value)) return
  emit('update:modelValue', result.value)
}

/* ON COMMIT: ENTER, OR LEAVING THE FIELD. With `commit="leave"` the number typed is given here, by the
 * rule in controls/core/numberCommit: once, and only where it differs from the number held. While the
 * user types, a number the parent accepts or refuses moves nothing under the caret, and an unfinished "1."
 * stays as typed; with `commit="typing"`, a parent that answers with another number (a clamped one, say)
 * has it drawn at once. At the commit the box
 * is set to what `shown` gives once the parent has had its turn: a parent that accepted holds the number
 * typed, so the text stays as typed; one that refused, or answered with another value, leaves the box on
 * a number the model does not hold, and the box then draws the model's. A number left unfinished ("1.",
 * "-") has no value to commit, so it goes back to the model's too. */
function commitBox(el: HTMLInputElement) {
  if (props.commit === 'leave' || inSet.value) {
    const c = numberCommit(boxNow(el), readBox)
    if (c.kind === 'give') emit('update:modelValue', c.value ?? undefined)
  }
  nextTick(() => {
    const held = shown()
    if (el.value !== held || el.validity.badInput) el.value = held
  })
}
function onEnter(e: KeyboardEvent) {
  if (e.isComposing) return
  commitBox(e.target as HTMLInputElement)
}
function onBlur(e: FocusEvent) {
  commitBox(e.target as HTMLInputElement)
}
/* ESCAPE puts the held number back where the box holds anything else, and uses the key. With nothing
   typed the key goes on, to the dialog or panel that holds the field. An input method composing keeps
   its Escape. */
function onEscape(e: KeyboardEvent) {
  const el = e.target as HTMLInputElement
  if (e.isComposing || !holdsTyped(boxNow(el))) return
  e.preventDefault()
  el.value = heldText()
}

/* THE ARROWS. The browser's own pair is hidden: it is drawn in the page's `color-scheme`, so on a dark
 * theme in a page that declares none it is a white box. The kit draws its pair in the theme's colours,
 * and a press steps the input the way the browser's arrows do: `stepUp` and `stepDown` honour min, max
 * and step, and the input then fires `input` and `change` as it does for the browser's pair. Holding
 * the mouse down steps again after 400 ms, then every 60 ms, until it is let go or leaves the arrow.
 * The arrow keys step the input itself and are unchanged. The pair is not in the accessibility tree,
 * as the browser's is not: the input stays a spin button with its own value. A read-only field is
 * not stepped: `stepUp` and `stepDown` ignore `readonly`, so the pair checks it here, and the input's
 * own `readonly` stops typing, the wheel and its own arrow keys. */
let repeat: ReturnType<typeof setTimeout> | undefined
const fixed = () => props.disabled || props.readonly
function stepOnce(dir: 1 | -1) {
  if (!box || fixed()) return
  if (inSet.value) {
    const to = memberFrom(box, dir)
    if (to === undefined) return
    box.value = String(to)
  } else if (dir > 0) box.stepUp()
  else box.stepDown()
  box.dispatchEvent(new Event('input', { bubbles: true }))
  box.dispatchEvent(new Event('change', { bubbles: true }))
}
/* OVER A SET, a step goes to the neighbouring member of the number in the box: the text typed when it
   reads as a number, the number held otherwise. From an empty box the up arrow goes to the lowest
   member and the down arrow to the highest. Past an end there is no step, and nothing is fired. */
function memberFrom(el: HTMLInputElement, dir: 1 | -1): number | undefined {
  const read = el.validity.badInput ? { commit: false as const } : coerceNumberInput(el.value)
  const from = read.commit && read.value !== undefined ? read.value : props.modelValue
  return neighbour(set.value, from ?? (dir > 0 ? -Infinity : Infinity), dir)
}
/* The arrow keys over a set step as the kit's arrows do. Without a set they are the input's own. */
function onArrowKey(e: KeyboardEvent, dir: 1 | -1) {
  if (!inSet.value || e.isComposing) return
  e.preventDefault()
  stepOnce(dir)
}
function stopRepeat() {
  clearTimeout(repeat)
  repeat = undefined
  window.removeEventListener('pointerup', stopRepeat)
  window.removeEventListener('pointercancel', stopRepeat)
}
function onArrowDown(e: PointerEvent, dir: 1 | -1) {
  if (e.button !== 0 || fixed()) return
  // The caret stays in the input, so Enter and leaving the box commit as they do after typing.
  e.preventDefault()
  box?.focus()
  stopRepeat()
  stepOnce(dir)
  const again = () => {
    stepOnce(dir)
    repeat = setTimeout(again, 60)
  }
  repeat = setTimeout(again, 400)
  window.addEventListener('pointerup', stopRepeat)
  window.addEventListener('pointercancel', stopRepeat)
}
onBeforeUnmount(stopRepeat)
</script>

<template>
  <div
    class="aether-numberfield"
    :class="{ 'aether-numberfield--disabled': disabled, 'aether-numberfield--readonly': readonly }"
    v-bind="rootAttrs"
  >
    <input
      :ref="holdBox"
      v-bind="inputAttrs"
      type="number"
      :value="shown()"
      :min="lowest"
      :max="highest"
      :step="stepAttr"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      @input="onInput"
      @keydown.enter="onEnter"
      @keydown.escape="onEscape"
      @keydown.up="onArrowKey($event, 1)"
      @keydown.down="onArrowKey($event, -1)"
      @blur="onBlur"
    />
    <span class="aether-numberfield__arrows" aria-hidden="true">
      <span class="aether-numberfield__arrow" data-step="up" @pointerdown="onArrowDown($event, 1)" @pointerleave="stopRepeat">
        <svg viewBox="0 0 8 5" width="8" height="5"><path d="M1 4 4 1l3 3" /></svg>
      </span>
      <span class="aether-numberfield__arrow" data-step="down" @pointerdown="onArrowDown($event, -1)" @pointerleave="stopRepeat">
        <svg viewBox="0 0 8 5" width="8" height="5"><path d="M1 1l3 3 3-3" /></svg>
      </span>
    </span>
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
  background: var(--aether-field-ground);
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-field-radius);
  /* The kit's field height (ui-kit.css); the input sits on its middle. */
  min-height: var(--aether-field-height);
  padding: 0 9px;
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
/* READ-ONLY: TextField's read-only look, on the box: full ink, the edge in --aether-field-readonly-edge, an
   arrow for the pointer and no caret. Focus still draws its edge (the rule above wins on specificity). */
.aether-numberfield--readonly {
  border-color: var(--aether-field-readonly-edge);
  cursor: default;
}
.aether-numberfield--readonly input[type='number'] {
  cursor: default;
  caret-color: transparent;
}
.aether-numberfield input[type='number'] {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
  font: inherit;
  font-size: var(--aether-field-font-size);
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
/* The browser's arrows, hidden: the kit draws its own below. */
.aether-numberfield input[type='number']::-webkit-inner-spin-button,
.aether-numberfield input[type='number']::-webkit-outer-spin-button {
  -webkit-appearance: none;
  appearance: none;
  margin: 0;
}
.aether-numberfield input[type='number'] {
  -moz-appearance: textfield;
  appearance: textfield;
}
/* The kit's pair, where the browser's stood: shown while the box is under the mouse or holds the caret,
   as the browser's were, with its room kept so the number does not move when it shows. */
.aether-numberfield__arrows {
  flex: none;
  display: grid;
  grid-template-rows: 1fr 1fr;
  width: 14px;
  height: 22px;
  visibility: hidden;
}
.aether-numberfield:focus-within .aether-numberfield__arrows {
  visibility: visible;
}
@media (hover: hover) {
  .aether-numberfield:hover .aether-numberfield__arrows {
    visibility: visible;
  }
}
.aether-numberfield--disabled .aether-numberfield__arrows {
  visibility: hidden;
}
.aether-numberfield__arrow {
  display: grid;
  place-items: center;
  border-radius: 3px;
  color: var(--aether-ink-soft);
  cursor: default;
}
.aether-numberfield__arrow svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
@media (hover: hover) {
  .aether-numberfield__arrow:hover {
    background: var(--aether-panel);
    color: var(--aether-ink);
  }
  .aether-numberfield--readonly .aether-numberfield__arrow:hover {
    background: none;
    color: var(--aether-ink-soft);
  }
}
/* A read-only field's pair is drawn disabled: dimmed, and with no fill under the mouse (above), since a
   press does not step it. It still shows where the live pair shows, so the field reads as a number it
   cannot change. */
.aether-numberfield--readonly .aether-numberfield__arrow {
  opacity: 0.4;
}
/* None on touch, where the browser drew none: a finger types the number. */
@media (pointer: coarse) {
  .aether-numberfield__arrows {
    display: none;
  }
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
