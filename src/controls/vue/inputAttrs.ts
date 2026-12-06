/* A field whose control is an input inside a wrapper sends a caller's attributes to two places, so
 * NumberField and SearchField draw the split from here and cannot drift apart.
 *
 * The input is the control, so the attributes that name, describe and set up a control reach it: `id`
 * (a <label for> points at it), every `aria-*`, and the attributes only a form control reads:
 * `inputmode` and `enterkeyhint`, which choose the keyboard a phone shows, and `name` and
 * `autocomplete`. The rest (a class, a style, data-* and listeners) stay on the wrapper, which is the
 * box a caller lays out; a listener there still hears what the input does, by bubbling.
 *
 * A component that calls this sets `defineOptions({ inheritAttrs: false })` and binds both halves. */
import { computed, useAttrs, type ComputedRef } from 'vue'

const FOR_INPUT = new Set(['id', 'inputmode', 'enterkeyhint', 'name', 'autocomplete'])

const forInput = (key: string): boolean =>
  FOR_INPUT.has(key.toLowerCase()) || key.startsWith('aria-')

export function useInputAttrs(): {
  inputAttrs: ComputedRef<Record<string, unknown>>
  rootAttrs: ComputedRef<Record<string, unknown>>
} {
  const attrs = useAttrs()
  const half = (input: boolean) =>
    computed(() => Object.fromEntries(Object.entries(attrs).filter(([k]) => forInput(k) === input)))
  return { inputAttrs: half(true), rootAttrs: half(false) }
}
