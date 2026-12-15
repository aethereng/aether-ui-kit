<script setup lang="ts">
/* A line of words with values in it: "Peak 81.4 °C after 12 s". The caller writes the line once,
 * naming each value in braces where it goes, and hands the values over as they arrive.
 *
 * EACH VALUE IS A <data> ELEMENT, its machine value in `value` and its text in figures of one width
 * (`tabular-nums`), so a value that changes keeps its place and a script or a test can read the
 * number without parsing the words.
 *
 * ONE SENTENCE TO A SCREEN READER. The whole line is one inline element whose text runs on, values
 * included; nothing in it is a separate region, a live region or hidden text.
 *
 * A VALUE NOT THERE YET shows `pending`, an ellipsis by default, so the line keeps its words while
 * the number is worked out. A value the template does not name draws nothing: the values object
 * can carry more than one line needs.
 *
 * NO COLOUR OF ITS OWN. The line takes the colour, size and face of whatever holds it: a caption, a
 * card, a legend. */
import { computed } from 'vue'
import type { FigureLineProps } from '../core/types'

const props = withDefaults(defineProps<FigureLineProps>(), { format: undefined, pending: '…' })

type Piece = { kind: 'text'; text: string } | { kind: 'value'; value: number; text: string; power: string } | { kind: 'pending'; text: string }

/* A value's text that ends in a power of ten, as resultText prints one: "2.75×10⁻⁴". The power's superscript characters
 * are drawn in a span of their own at a larger size, since a face that has no superscripts (a latin subset of a web
 * font) leaves them to a fallback that draws them at half a digit's height. The characters stay as they are, so a copy
 * and a screen reader get the same text. */
const POWER = /(×10)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/
const valuePiece = (value: number, text: string): Piece => {
  const m = POWER.exec(text)
  return m ? { kind: 'value', value, text: text.slice(0, m.index + m[1]!.length), power: m[2]! } : { kind: 'value', value, text, power: '' }
}

/* The grammar of a name in braces. Braces round anything else are words and stay as they are. */
const NAME = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g

const pieces = computed<Piece[]>(() => {
  const out: Piece[] = []
  let from = 0
  for (const m of props.template.matchAll(NAME)) {
    if (m.index > from) out.push({ kind: 'text', text: props.template.slice(from, m.index) })
    const v = Object.prototype.hasOwnProperty.call(props.values, m[1]!) ? props.values[m[1]!] : undefined
    if (v === undefined) out.push({ kind: 'pending', text: props.pending })
    else if (typeof v === 'number') out.push(valuePiece(v, props.format ? props.format(v) : String(v)))
    else out.push(valuePiece(v.value, v.text))
    from = m.index + m[0].length
  }
  if (from < props.template.length) out.push({ kind: 'text', text: props.template.slice(from) })
  return out
})
</script>

<template>
  <span class="aether-figure-line">
    <template v-for="(p, i) in pieces" :key="i">
      <data v-if="p.kind === 'value'" class="aether-figure-line__value" :value="p.value">{{ p.text }}<span v-if="p.power" class="aether-figure-line__power">{{ p.power }}</span></data>
      <span v-else-if="p.kind === 'pending'" class="aether-figure-line__pending">{{ p.text }}</span>
      <template v-else>{{ p.text }}</template>
    </template>
  </span>
</template>

<style scoped>
/* Figures of one width, so a value that changes keeps the words after it in place. Nothing else: the
   line's colour, size and face are its holder's. */
.aether-figure-line__value {
  font-variant-numeric: tabular-nums;
}
/* A power of ten's superscripts at 1.35 times the value's size, so they draw at about three quarters of a digit's
   height where the value's own size draws them at about half; no line height of its own, so the line keeps its height. */
.aether-figure-line__power {
  font-size: 1.35em;
  line-height: 0;
}
</style>
