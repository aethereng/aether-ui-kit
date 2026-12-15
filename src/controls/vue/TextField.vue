<script setup lang="ts">
/* Free text, single- or multi-line.
 *
 * `multiline` is a PROP rather than a second component, and that is the kit's own rule applied
 * consistently: different INTERACTION means a different component, different SHAPE means a prop.
 * A textarea types exactly like an input: same data, same commit-per-keystroke, same bordered box;
 * and only its shape differs, which is the `enum` variant case. NumberField is a component for
 * the opposite reason: it cannot commit per keystroke without making "1.5" unreachable. */

import { nextTick, ref, useAttrs, watch } from 'vue'
import { attrsHalf } from './inputAttrs'

/* A caller's attributes. Without a suffix or an icon the input (or textarea) is the whole field and
   takes them all, as it did when it was the root. With either the box is a wrapper, as NumberField's
   is, and inputAttrs.ts splits them by layout: a class and a style to the box, which a caller lays out,
   and every other attribute to the input, as without them: `id`, `aria-*`, `name`, `autocomplete`,
   `maxlength`, `inputmode`, data-* and listeners (a caller's @blur or @focus does not bubble). The split
   is read in the render, only where the box is drawn, so a field without one keeps no state for it. */
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const boxAttrs = () => attrsHalf(attrs, 'layout', false)
const fieldAttrs = () => attrsHalf(attrs, 'layout', true)
/* INVALID is read from the caller's `aria-invalid`, which is what announces it: one attribute says it
   to a screen reader and draws the danger edge, so the two cannot disagree. Read in the render. */
function invalid(): boolean {
  const v = attrs['aria-invalid']
  return v !== undefined && v !== null && v !== false && v !== 'false'
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    multiline?: boolean
    /** Visible rows when multiline. Ignored otherwise, and ignored once `autogrow` takes over:
     *  kept only as the height the very first paint uses, before JS has measured anything. */
    rows?: number
    placeholder?: string
    disabled?: boolean
    /** Shows text that cannot be changed here, in full ink with a legible edge and no typing caret. It
     *  still takes focus, so the text can be selected and copied. */
    readonly?: boolean
    /** Multiline only. Height tracks content instead of a fixed `rows`, growing and shrinking
     *  live: both on typing and when `modelValue` changes from OUTSIDE (a caller reassigning
     *  the field's value). Also switches `resize` off: once
     *  height is no longer something to drag, the browser's own corner-triangle glyph is
     *  leftover affordance for a gesture that no longer does anything. No min-height here for
     *  the same reason the multiline rule above has none; that is the caller's layout to set. */
    autogrow?: boolean
    /** One line only. Words drawn inside the box after the text, a unit or an extension, in
     *  NumberField's suffix look. Not part of the value and not a tab stop; the kit never reads it. */
    suffix?: string
  }>(),
  { multiline: false, rows: 3, placeholder: undefined, disabled: false, readonly: false, autogrow: false, suffix: undefined },
)

/** autogrow only. The rows it grows to before it stops pushing on whatever layout it sits in and
 *  starts scrolling internally instead: unbounded growth is fine for the field but not for the panel
 *  around it, which is exactly what held-down Enter demonstrates. 8 is a working ceiling: there is
 *  no natural "right" ceiling, only a layout it should stop pushing on. */
const MAX_ROWS = 8

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const slots = defineSlots<{
  /** One line only; a multiline field takes none. A leading icon inside the box before the text, the
   *  caller's own markup (the kit's Icon, an inline SVG, a font glyph), drawn at --aether-icon-size in
   *  the soft ink. It is decoration and aria-hidden: the field's own label names it. A press on it
   *  puts the focus in the input. */
  icon?: () => unknown
}>()

const textareaEl = ref<HTMLTextAreaElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)

/* The icon is not a control, so a press on it is a press on the field: the focus goes to the input.
   The press's own default is held back, so an input that already has the focus keeps it and does not
   commit on a blur it never wanted. */
function focusInput(e: MouseEvent) {
  e.preventDefault()
  inputEl.value?.focus()
}

function grow() {
  const el = textareaEl.value
  if (!el) return
  // Reset before measuring: a textarea already holding an explicit height only ever reports
  // that height back from scrollHeight, never a smaller one, so shrinking on deletion needs
  // the browser to recompute from scratch first.
  el.style.height = 'auto'
  // scrollHeight is content + padding, NEVER border -- but .aether-textfield is border-box, so
  // `height` sets content + padding + border. Setting height straight to scrollHeight is short
  // by exactly the border width, which reads as the last line's descenders getting clipped.
  const cs = getComputedStyle(el)
  const borders = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)
  // Same box-model math as the height itself, run as a ceiling instead of a target: line-height
  // is explicit on .aether-textfield precisely so this (and the height calc above) has a real
  // number to multiply rather than "normal", which parseFloat can't do anything with.
  const padding = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
  const maxPx = parseFloat(cs.lineHeight) * MAX_ROWS + padding + borders
  el.style.height = `${Math.min(el.scrollHeight + borders, maxPx)}px`
}

if (props.autogrow) {
  // One path covers both triggers: typing emits update:modelValue, the caller's v-model writes
  // it back into the `modelValue` prop, and that is what this watches; so a caller
  // reassigning the value directly re-measures exactly the same way typing does, with no
  // separate DOM 'input' listener needed for either case.
  watch(() => props.modelValue, () => nextTick(grow), { immediate: true })
  // The mount-time measurement above can still be wrong regardless: it runs against whatever
  // font is ACTUALLY painted at that instant, and on a first load that's routinely a fallback
  // (this component makes no assumption about which font loads it, or
  // when (that's entirely the host's stylesheet). A narrower fallback wraps fewer lines than
  // the real font will, so the very first grow() undersizes the box, and nothing re-measures
  // afterward; until an edit happens to call grow() again, well after the font has settled,
  // which is why retyping "fixes" it. document.fonts.ready is the actual signal to wait for.
  if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(grow)
}

function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement | HTMLTextAreaElement).value)
}

/* ON COMMIT: ENTER, OR LEAVING THE FIELD. While the user types, a keystroke the parent accepts or refuses
 * moves nothing under the caret; a parent that answers with another value (upper-cased, say) has it drawn
 * at once, and the browser puts the caret at the end. When the user commits, the box is set back to `modelValue` once the
 * parent has had its turn: a parent that accepted has already moved it there, and one that refused, or
 * answered with a value it already held, leaves the box on text the model does not hold. A textarea takes
 * Enter as a new line, so it commits on leaving only. Enter that confirms an IME candidate is not a commit. */
function settle(el: HTMLInputElement | HTMLTextAreaElement) {
  nextTick(() => {
    if (el.value !== props.modelValue) el.value = props.modelValue
    if (props.autogrow && props.multiline) grow()
  })
}
function onEnter(e: KeyboardEvent) {
  if (e.isComposing) return
  settle(e.target as HTMLInputElement)
}
function onBlur(e: FocusEvent) {
  settle(e.target as HTMLInputElement | HTMLTextAreaElement)
}
</script>

<template>
  <textarea
    v-if="multiline"
    ref="textareaEl"
    class="aether-textfield aether-textfield--multiline"
    :class="{ 'aether-textfield--autogrow': autogrow, 'aether-textfield--invalid': invalid(), 'aether-textfield--readonly': readonly }"
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    v-bind="$attrs"
    @input="onInput"
    @blur="onBlur"
  />
  <!-- NumberField's construction: the border on the box, the icon first, a borderless input inside it,
       the suffix after it. -->
  <span
    v-else-if="suffix || slots.icon"
    class="aether-textfield aether-textfield--box"
    :class="{
      'aether-textfield--suffix': suffix,
      'aether-textfield--icon': slots.icon,
      'aether-textfield--invalid': invalid(),
      'aether-textfield--disabled': disabled,
      'aether-textfield--readonly': readonly,
    }"
    v-bind="boxAttrs()"
  >
    <span v-if="slots.icon" class="aether-textfield__icon" aria-hidden="true" @mousedown="focusInput"><slot name="icon" /></span>
    <input
      ref="inputEl"
      type="text"
      class="aether-textfield__input"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      v-bind="fieldAttrs()"
      @input="onInput"
      @keydown.enter="onEnter"
      @blur="onBlur"
    />
    <span v-if="suffix" class="aether-textfield__suffix">{{ suffix }}</span>
  </span>
  <input
    v-else
    type="text"
    class="aether-textfield"
    :class="{ 'aether-textfield--invalid': invalid(), 'aether-textfield--readonly': readonly }"
    :value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    v-bind="$attrs"
    @input="onInput"
    @keydown.enter="onEnter"
    @blur="onBlur"
  />
</template>

<style scoped>
.aether-textfield {
  box-sizing: border-box;
  width: 100%;
  font: inherit;
  font-size: var(--aether-field-font-size);
  /* `font: inherit` resets line-height along with everything else, and nothing below sets it
     back; so it falls through to the font's own "normal", whatever that resolves to. Most
     fonts distribute that leading unevenly above vs. below the glyphs, which is invisible on a
     single line (padding absorbs it symmetrically either way) but reads as mismatched top/
     bottom padding once autogrow's height comes from the same box-model math this pins. */
  line-height: 1.5;
  color: var(--aether-ink);
  background: var(--aether-field-ground);
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-field-radius);
  padding: 7px 9px;
  accent-color: var(--aether-cool);
}
/* One line: the kit's field height (ui-kit.css), with the text set on its middle. `input` in the
   selector keeps this below the form's labelPlacement="inside" padding in specificity, so a label
   inside the box still makes it taller. A multi-line field keeps its padding and its rows. */
input.aether-textfield {
  min-height: var(--aether-field-height);
  padding-block: 0;
}
.aether-textfield:focus {
  outline: none;
  border-color: var(--aether-ink-soft);
}
/* Dimmed as the other disabled controls are. The faint ink it had alone is the ink of a placeholder, so
   a locked value read as an empty field asking for text. */
.aether-textfield:disabled,
.aether-textfield--disabled {
  cursor: default;
  opacity: 0.55;
}
/* WITH A SUFFIX OR AN ICON the box is a wrapper in the field's own look (the rule above), the input
   inside it has no edge, the icon sits before it and the suffix after it: NumberField's construction.
   Focus is drawn on the box, the thing with the border. */
.aether-textfield--box {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: var(--aether-field-height);
  padding-block: 0;
  cursor: text;
}
.aether-textfield--box:focus-within {
  border-color: var(--aether-ink-soft);
}
/* THE ICON: 10px in from the edge and 8px before the text, at the kit's icon size in the soft ink, on
   the box's middle. Its span takes the size so anything in the slot that inherits it lands there (the
   kit's Icon, drawn at 1em, and a font glyph), and any <svg> at any depth is sized to it, as Button's
   #icon is: through :deep, as the slotted markup carries the caller's scope and not this part's. The
   2px margin and the box's 6px gap make the 8px. */
.aether-textfield--icon {
  padding-left: 10px;
}
.aether-textfield__icon {
  display: inline-flex;
  flex: none;
  line-height: 0;
  font-size: var(--aether-icon-size);
  color: var(--aether-ink-soft);
  margin-right: 2px;
}
.aether-textfield__icon :deep(svg) {
  width: var(--aether-icon-size);
  height: var(--aether-icon-size);
  display: block;
}
.aether-textfield__input {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
  font: inherit;
  line-height: inherit;
  color: inherit;
  border: 0;
  background: transparent;
  padding: 0;
  border-radius: 0;
  outline: none;
  accent-color: var(--aether-cool);
}
.aether-textfield--disabled .aether-textfield__input {
  cursor: default;
}
/* NumberField's suffix, declaration for declaration. */
.aether-textfield__suffix {
  flex: none;
  font-size: 12px;
  color: var(--aether-ink-soft);
  white-space: nowrap;
  /* the unit is not a value: never let it be selected instead of the text */
  user-select: none;
}
/* READ-ONLY: text that cannot be changed here. Full ink, as an editable field's, on the same surface, the edge
   in --aether-field-readonly-edge, and nothing that offers typing: the pointer stays an arrow and the box shows
   no caret. Focus still draws its edge (the rules above), so a keyboard reader sees where it is while selecting
   the text, and an invalid edge (below) still wins. */
.aether-textfield--readonly {
  border-color: var(--aether-field-readonly-edge);
  cursor: default;
  caret-color: transparent;
}
.aether-textfield--readonly .aether-textfield__input {
  cursor: default;
  caret-color: transparent;
}
/* INVALID: the caller's `aria-invalid`. The edge takes the danger tone, focused too, so a refused value
   still reads as refused while it is being fixed. */
.aether-textfield--invalid,
.aether-textfield--invalid:focus,
.aether-textfield--invalid:focus-within {
  border-color: var(--aether-tone-danger);
}
.aether-textfield--multiline {
  /* Vertical only: a textarea that can be dragged wider escapes whatever column it sits in, and
     in a form that column is the layout.
     NO min-height. One was tried and removed: the height a textarea wants is what `rows` says, and
     a floor here fought labelPlacement="inside", whose 17px top padding then pushed the field 7px
     past where it had always been.
     No scrollbar rule here any more: a fixed-`rows` field whose content outgrew it gets one from
     the kit-wide `*::-webkit-scrollbar*` / `:root { scrollbar-* }` rules in ui-kit.css, same as
     every other scrolling surface the kit draws. This component used to carry its own, narrower
     copy; keeping one scrollbar treatment in one place is the point of making it global. */
  resize: vertical;
}
/* The UA's own corner-triangle glyph (the browser's grey diagonal lines), replaced with a plain
   tinted patch in the kit's own accent. Chromium/WebKit only (Firefox exposes no equivalent,
   and "best-effort" there already accepts gaps like this one); but of that pair, only Chromium
   is a *supported* browser, so this reaches the target.
   Unconditional rather than gated on :hover/:focus on purpose: the datetime-edit rule above
   is the proof this kit already has that a UA sub-element rarely receives the state selector
   you would reach for first (:focus there never fires; the sub-field just isn't what focus
   lands on): an unconditional background was the one thing proven, in-browser, to paint. */
.aether-textfield--multiline::-webkit-resizer {
  /* The resizer's box is a plain square; a flat background-color fills the whole thing. A
     diagonal split (135deg = top-left to bottom-right) leaves the near half transparent and
     tints only the half actually in the corner, which is what reads as a triangle instead of a
     block.
     --aether-scrollbar, not --aether-cool-wash, --aether-cool-soft or --aether-cool directly:
     the first two were tried and both read wrong at this size (wash barely-there, soft rough
     against the light theme's cream surface), and --aether-scrollbar is the token that carries
     whichever solid colour a host has settled on for scrolling chrome: the resizer is the same
     kind of chrome as the scrollbar it sits beside, so it takes the same token. See
     --aether-scrollbar's definition in ui-kit.css. */
  background: linear-gradient(135deg, transparent 50%, var(--aether-scrollbar) 50%);
}
.aether-textfield--autogrow {
  resize: none;
  /* auto, not hidden: below MAX_ROWS there is nothing TO scroll (height already fits scrollHeight
     exactly), so this paints nothing until content actually hits the ceiling -- at which point
     it needs to scroll the overflow. Also textfield--multiline's
     own class, so it already carries that variant's ::-webkit-scrollbar theming: no separate
     rule needed for the capped case specifically. */
  overflow-y: auto;
}
</style>
