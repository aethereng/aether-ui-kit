<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import Callout from '@aether/ui-kit/controls/callout'

/* Same division of labour Badge documents: the kit maps a tone to pixels and to an accessible
   severity word, and the caller decides which tone a domain state deserves. The difference is
   that a Callout also has to survive being read aloud and being printed, so the severity is text
   in the accessibility tree rather than only a colour. */
type Verdict = 'pass' | 'near-limit' | 'fail'
const toneOf: Record<Verdict, 'success' | 'warning' | 'danger'> = {
  pass: 'success',
  'near-limit': 'warning',
  fail: 'danger',
}
const checks: { verdict: Verdict; title: string; note: string }[] = [
  {
    verdict: 'pass',
    title: 'Cross-section resistance',
    note: 'Utilisation 0.62 against the governing interaction. Within limits.',
  },
  {
    verdict: 'near-limit',
    title: 'Lateral-torsional buckling',
    note: 'Utilisation 0.97. Inside the limit, but a change in restraint spacing would move it out.',
  },
  {
    verdict: 'fail',
    title: 'Bolt shear',
    note: 'Utilisation 1.14. Over the limit.',
  },
]
</script>

<template>
  <div class="g-ex g-ex--full g-callout-rows">
    <Callout>No title, and the default tone, <code>info</code>.</Callout>

    <!-- Domain -> tone, resolved by the caller. -->
    <Callout v-for="c in checks" :key="c.title" :tone="toneOf[c.verdict]" :title="c.title">
      {{ c.note }}
    </Callout>

    <!-- The reason this is not a Toast. It stays, it prints, and it holds a paragraph rather than a
         line of text. -->
    <Callout tone="warning" title="Wind cases left out">
      <p>The wind cases were not run, so the utilisations above cover gravity only.</p>
      <p>Run them before this report is issued.</p>
    </Callout>
  </div>
</template>

<style scoped>
/* A callout is a block: it takes the example's width. */
.g-callout-rows {
  align-items: stretch;
}
/* A paragraph inside a callout keeps the callout's own size: the gallery's rule for a bare <p> in a
   demo is smaller, and drew the two-paragraph callout in smaller type than the others. */
.g-callout-rows :deep(p) {
  margin: 0 0 8px;
  font-size: inherit;
  line-height: inherit;
}
</style>
