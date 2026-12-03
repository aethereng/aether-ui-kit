<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Disclosure from '@aether/ui-kit/controls/disclosure'

/* Controlled, like NetworkGraph/Gantt/Player: the caller owns `open`, and `v-model:open` is the
   binding. One ref per panel here rather than none, because a real consumer usually keys open-state
   by row (an id, a filename) and often persists it, which a self-managing panel cannot express.

   Why this is not a <details>/<summary>, which would have given the keyboard and screen-reader
   contract for free: everything after a <summary> is hidden while the panel is CLOSED, so a header
   control that must stay reachable when collapsed cannot live there; and nesting it inside the
   <summary> instead flattens it in the accessibility tree. The `#aside` slot below is that case,
   and it is the reason this component owns its header row. */
const options = ref(true)
const limits = ref(false)
const diagnostics = ref(false)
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

  <!-- A shut panel is hidden with hidden="until-found", so find-in-page still reaches its text and
       fires beforematch, which the component turns into update:open. -->
  <p class="g-hint">Find-in-page opens a shut panel: shut the first, then Ctrl+F for “measures”.</p>
</template>

<style scoped>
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
