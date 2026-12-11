<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Disclosure from '@aether/ui-kit/controls/disclosure'

/* Controlled, like NetworkGraph/Gantt/Player: the caller owns `open`, and `v-model:open` is the
   binding. One ref per panel here, because a real consumer usually keys open-state by row (an id,
   a filename) and often persists it, which a self-managing panel cannot express.

   Why this is not a <details>/<summary>, which would have given the keyboard and screen-reader
   contract for free: everything after a <summary> is hidden while the panel is CLOSED, so a header
   control that must stay reachable when collapsed cannot live there; and nesting it inside the
   <summary> instead flattens it in the accessibility tree. The `#aside` slot below is that case,
   and it is the reason this component owns its header row. */
const options = ref(true)
const limits = ref(false)
const diagnostics = ref(false)
const moment = ref(false)
const how = ref(false)
const saved = ref(false)
</script>

<template>
  <div class="g-ex g-ex--full">
    <span class="g-variant">label and meta</span>
    <Disclosure v-model:open="options" label="Advanced options" meta="4 set · 2 left at default">
      <p>
        Anything can go in the region: a form, a table, a chart. The panel measures nothing and
        lays out nothing inside it; it only shows and hides.
      </p>
    </Disclosure>
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">#head: a name, a colour ramp and a value, in one toggle</span>
    <Disclosure v-model:open="moment" label="Bending moment, 0 to 12.5 kNm">
      <template #head>
        <strong class="g-head-name">Bending moment</strong>
        <span class="g-head-ramp" aria-hidden="true" />
        <span class="g-head-value">0 to 12.5 kNm</span>
      </template>
      <p>The head is drawn by the caller and stays one button; its label is the toggle's accessible name.</p>
    </Disclosure>
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">#aside: a link that stays while it is shut</span>
    <Disclosure v-model:open="limits" label="Rate limits" meta="inherited from the parent policy">
      <template #aside>
        <a class="g-aside-link" href="#disclosure" @click.prevent>Docs ↗</a>
      </template>
      <p>Tab from the toggle reaches the link next, and the link stays while the panel is shut.</p>
    </Disclosure>
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">disabled</span>
    <Disclosure v-model:open="diagnostics" label="Diagnostics" meta="nothing to show yet" disabled>
      <p>Unreachable while disabled.</p>
    </Disclosure>
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">variant="quiet": a line of small words under a paragraph</span>
    <p class="g-quiet-text">The solver answered at degree 4, in 12 ms.</p>
    <Disclosure v-model:open="how" variant="quiet" label="How it was solved">
      <p class="g-quiet-text">Gauss quadrature at three points per element, then one back substitution.</p>
    </Disclosure>
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">native: a details element, which opens with no script</span>
    <Disclosure v-model:open="saved" native label="Assumptions" meta="opens in a page saved as HTML">
      <p>A page saved with its script left out still opens this panel: the browser opens a details element itself.</p>
    </Disclosure>
  </div>

  <!-- A shut panel is hidden with hidden="until-found", so find-in-page still reaches its text and
       fires beforematch, which the component turns into update:open. -->
  <p class="g-hint">Find-in-page opens a shut panel: shut the first, then Ctrl+F for “measures”.</p>
</template>

<style scoped>
/* The head's content is the caller's markup too: a ramp of the kit's two marks and a value at the row's end. */
.g-head-name {
  font-size: 14px;
}
.g-quiet-text {
  margin: 0;
  font-size: 14px;
}
.g-head-ramp {
  flex: none;
  width: 72px;
  height: 8px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--aether-mark-cool), var(--aether-mark-warm));
}
.g-head-value {
  margin-left: auto;
  color: var(--aether-ink-soft);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
/* The aside is the caller's markup, so the caller styles it; the kit ships no link appearance. The
   padding is room round the words for the pressed tint, with rounded corners; the margin takes it
   back, so nothing moves. */
.g-aside-link {
  flex: none;
  color: var(--aether-cool);
  font-size: 12px;
  text-decoration: none;
  white-space: nowrap;
  padding: 2px 4px;
  margin: -2px -4px;
  border-radius: 4px;
}
@media (hover: hover) {
  .g-aside-link:hover {
    text-decoration: underline;
  }
}
</style>
