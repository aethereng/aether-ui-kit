/* A field whose control is an input inside a wrapper sends a caller's attributes to two places, so
 * NumberField and SearchField draw the split from here and cannot drift apart.
 *
 * The input is the control, so the attributes that name, describe and set up a control reach it: `id`
 * (a <label for> points at it), every `aria-*`, and the attributes only a form control reads:
 * `inputmode` and `enterkeyhint`, which choose the keyboard a phone shows, `name`, `autocomplete`,
 * `readonly`, `required`, `form` and `list`, each of which does nothing on the wrapper. The rest (a
 * class, a style, data-* and listeners) stay on the wrapper, which is the box a caller lays out; a
 * listener there still hears what the input does, by bubbling.
 *
 * THE LAYOUT SPLIT. A field whose input, without its wrapper, is the whole field (TextField, whose
 * wrapper is there only for a suffix) asks for `'layout'`: the wrapper keeps `class` and `style`, the
 * box a caller lays out, and every other attribute reaches the input, data-*, `maxlength`, `pattern`
 * and listeners included, as they reach it where there is no wrapper.
 *
 * A component that calls this sets `defineOptions({ inheritAttrs: false })` and binds both halves. */
import { computed, useAttrs, type ComputedRef } from 'vue'

const FOR_INPUT = new Set(['id', 'inputmode', 'enterkeyhint', 'name', 'autocomplete', 'readonly', 'required', 'form', 'list'])
const FOR_LAYOUT = new Set(['class', 'style'])

const forInput = (key: string): boolean =>
  FOR_INPUT.has(key.toLowerCase()) || key.startsWith('aria-')

/** One half of a caller's attributes, split as useInputAttrs splits them: the input's (`input` true) or
 *  the wrapper's. Read in a render, for a field that draws its wrapper only in some cases and reads the
 *  split only there. */
export function attrsHalf(attrs: Record<string, unknown>, split: 'control' | 'layout', input: boolean): Record<string, unknown> {
  const toInput = split === 'layout' ? (key: string) => !FOR_LAYOUT.has(key) : forInput
  return Object.fromEntries(Object.entries(attrs).filter(([k]) => toInput(k) === input))
}

/** `split` 'control' (the default) sends the control's attributes above to the input and the rest to
 *  the wrapper; 'layout' keeps `class` and `style` on the wrapper and sends the rest to the input. */
export function useInputAttrs(split: 'control' | 'layout' = 'control'): {
  inputAttrs: ComputedRef<Record<string, unknown>>
  rootAttrs: ComputedRef<Record<string, unknown>>
} {
  const attrs = useAttrs()
  const half = (input: boolean) => computed(() => attrsHalf(attrs, split, input))
  return { inputAttrs: half(true), rootAttrs: half(false) }
}
