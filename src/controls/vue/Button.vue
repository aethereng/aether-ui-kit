<script setup lang="ts">
/* Thin Vue wrapper over the Button primitive. A header action button used across
 * every surface that has a header. Click handler is the caller's; this wrapper owns only
 * presentation + emit.
 *
 * Four looks, deliberately a closed set, chosen by one `tone`:
 *   none: a neutral action
 *   primary: the main action on a surface
 *   warning: an action on things that need a look
 *   danger: a destructive action (delete, discard), or one on things that failed
 * One prop rather than a boolean each, so two tones cannot be asked for at once.
 *
 * `count` draws a number before the label: a row of chips that each select or open what they count
 * is a row of these buttons, each in the tone of what it counts.
 *
 * There is deliberately NO pressed state (no aria-pressed). `on` is a LOOK, drawn for a button whose
 * panel or layer is on; what it announces is the caller's aria-expanded. Button is a STATELESS COMMAND, and that is the
 * line between it and RadioGroup (one chosen option) -- `.aether-button-group` exists in ui-kit.css
 * precisely because a joined row of commands is not a segmented control, and the touch-target
 * block leans on that same split. A control where several things can be simultaneously on is
 * Chip's contract already (`modelValue: V | Set<V>`, `toggle`).
 *
 * `#icon` is a SLOT rather than an `icon` prop on purpose: a prop implies an icon vocabulary,
 * and zero runtime dependencies is load-bearing for this kit. A slot lets the caller bring their
 * own SVG and costs the kit nothing. `label` stays required even for an icon-only button -- it
 * becomes the accessible name via aria-label, so an icon button is never unlabelled to a screen
 * reader. Pass `labelHidden` to render the icon alone. */
import { computed } from 'vue'
import type { ButtonProps } from '../core/types'

/* Props come from the EXPORTED ButtonProps rather than an inline literal, so the public type and
 * what the component accepts cannot diverge. They had: the exported type named three of the
 * seven props, so a caller typing its own state against it could not pass `danger` or `labelHidden`. */
const props = withDefaults(defineProps<ButtonProps>(), {
  tone: undefined,
  count: undefined,
  title: undefined,
  labelHidden: false,
  type: 'button',
  on: false,
  block: false,
  size: undefined,
  variant: undefined,
  href: undefined,
  summary: undefined,
})

/** The count as drawn: grouped in the reader's locale, so 1200 reads as 1,200 where that is the custom. */
const countText = computed(() => (props.count === undefined ? '' : props.count.toLocaleString()))
/** The accessible name, the count first. It is set as aria-label wherever the drawn text is not the plain label: an icon
 *  alone, rich content, or a count, whose figure and words are two boxes a reader could run together. */
const name = computed(() => (props.count === undefined ? props.label : `${countText.value} ${props.label}`))

/* A link when given an href: an <a> takes no type and no disabled, so a disabled link drops its href and says so with
 * aria-disabled; with no href it is not in the tab order. */
const emit = defineEmits<{
  click: []
}>()

const slots = defineSlots<{
  /** Rich content drawn in the label's place: a name beside a colour ramp and a value, a count before
   *  its words. `label` stays the accessible name (aria-label), so what the slot draws must say what
   *  `label` says. */
  default?: () => unknown
  /** Leading icon. The caller's own markup -- an inline SVG, a font glyph, anything. */
  icon?: () => unknown
  /** Trailing affordance, after the label: a dropdown caret, a disclosure chevron.
   *
   *  DECORATIVE, and rendered aria-hidden like `#icon`. The button's accessible name stays exactly
   *  `label`, so a caret cannot leak into it and a trailing slot cannot quietly become the thing a
   *  screen reader reads. Anything that carries meaning belongs in `label`, or in the aria-* the
   *  caller puts on the button -- a menu trigger's `aria-expanded` is the caller's to own, because
   *  only the caller knows what is open. */
  trailing?: () => unknown
}>()
</script>

<template>
  <component
    :is="href === undefined ? 'button' : 'a'"
    :type="href === undefined ? type : undefined"
    :href="href === undefined || disabled ? undefined : href"
    :aria-disabled="href !== undefined && disabled ? 'true' : undefined"
    :class="{
      'aether-button': true,
      'aether-button--primary': tone === 'primary',
      'aether-button--warning': tone === 'warning',
      'aether-button--danger': tone === 'danger',
      'aether-button--on': on,
      'aether-button--block': block,
      'aether-button--small': size === 'small',
      'aether-button--touch': size === 'touch',
      'aether-button--quiet': variant === 'quiet',
      'aether-button--link': variant === 'link',
      'aether-button--filled': variant === 'filled',
      'aether-button--icon': !!slots.icon,
      'aether-button--count': count !== undefined,
      'aether-button--trailing': !!slots.trailing,
      'aether-button--icon-only': !!slots.icon && labelHidden,
      'aether-button--summary': summary !== undefined && !slots.default,
    }"
    :disabled="href === undefined ? disabled : undefined"
    :title="title"
    :aria-label="(slots.icon && labelHidden) || slots.default || count !== undefined ? name : undefined"
    @click="emit('click')"
  >
    <span v-if="slots.icon" class="aether-button__icon" aria-hidden="true"><slot name="icon" /></span>
    <span v-if="count !== undefined" class="aether-button__count">{{ countText }}</span>
    <!-- The count and the words are two boxes, so a space between them keeps the button's text "3 errors"
         where it read "3errors". A button with a count is a flex row, which draws no text that is only a
         space, so the gap between them is the row's own. -->
    <template v-if="count !== undefined">{{ ' ' }}</template>
    <!-- labelHidden is honoured only alongside an icon: hiding the label of a button with no
         icon would render an empty control. -->
    <span v-if="slots.default" class="aether-button__content"><slot /></span>
    <template v-else-if="summary !== undefined"
      ><span class="aether-button__id">{{ label }}</span> <span class="aether-button__summary">{{ summary }}</span></template
    >
    <span v-else-if="!(slots.icon && labelHidden)">{{ label }}</span>
    <span v-if="slots.trailing" class="aether-button__trailing" aria-hidden="true"
      ><slot name="trailing"
    /></span>
  </component>
</template>
