<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Chip from '@aether/ui-kit/controls/chip'
import Badge from '@aether/ui-kit/controls/badge'
import Button from '@aether/ui-kit/controls/button'
import type { ChipOption } from '@aether/ui-kit/controls/core'

/* Multi-select: the caller owns the Set, the chip only reports a toggle. */
const active = ref<Set<string>>(new Set(['fact', 'risk']))

const chipOptions: ChipOption[] = [
  { value: 'fact', label: 'Facts', count: 6, dotColor: 'var(--aether-cool-soft)' },
  { value: 'idea', label: 'Ideas', count: 3 },
  { value: 'risk', label: 'Risks', count: 2, dotColor: 'var(--aether-warm)' },
  /* `muted` dims an option without disabling it: a filter whose count is zero but which should
     still be visible and clickable. Contrast with `disabled` below. */
  { value: 'link', label: 'Links', count: 0, muted: true },
  { value: 'urgent', label: 'Urgent', count: 4, color: 'var(--aether-warm)' },
  /* `swatch` takes a raw CSS declaration list rather than a colour, so a chip can carry the same
     encoding as the thing it filters; this is what lets a set of chips replace a legend
     instead of sitting beside one. */
  { value: 'planned', label: 'Planned', count: 5, swatch: 'border:1.5px dashed var(--aether-warm)' },
  { value: 'shipped', label: 'Shipped', count: 9, swatch: 'background:var(--aether-cool);opacity:.45' },
  /* disabled: unavailable, not merely empty. Click is a no-op. */
  { value: 'archived', label: 'Archived', count: 0, disabled: true },
  /* title: per-option explanatory text as the native tooltip. Known tradeoff: native `title`
     has no touch equivalent, so this text is unreachable on a phone and nothing errors. Fine
     for a hint; if the text is load-bearing, it needs a visible affordance instead. */
  {
    value: 'derived',
    label: 'Derived',
    count: 3,
    title: 'Computed from other fields. Not editable directly.',
  },
]

function toggle(v: string) {
  const next = new Set(active.value)
  if (next.has(v)) next.delete(v)
  else next.add(v)
  active.value = next
}

/* modelValue also takes a single value instead of a Set, for a one-active-chip filter. */
/* A chip that opens a panel, as an app's diagram toggle opens its scale: `controls` names the panel. */
const opens = ref<Set<string>>(new Set(['diagram', 'deflection']))
const opensOptions: ChipOption[] = [
  { value: 'diagram', label: 'Diagram ×1.0', controls: 'g-chip-diagram-scale' },
  { value: 'deflection', label: 'Deflection ×10' },
]
function toggleOpens(v: string) {
  const next = new Set(opens.value)
  if (next.has(v)) next.delete(v)
  else next.add(v)
  opens.value = next
}

const single = ref('all')
const singleOptions: ChipOption[] = [
  { value: 'all', label: 'All' },
  { value: 'mine', label: 'Mine', count: 4 },
  { value: 'stale', label: 'Stale', count: 2 },
]

/* variant="row" is the sidebar form: borderless, full width, count in its own right-hand column.
   FilterRail renders its vertical orientation out of these. */
const rows = ref<Set<string>>(new Set(['open']))
const rowOptions: ChipOption[] = [
  { value: 'open', label: 'Open', count: 4, dotColor: 'var(--aether-cool)', hint: 'Started and not yet closed' },
  { value: 'done', label: 'Done', count: 7 },
  { value: 'blocked', label: 'Blocked', count: 1, dotColor: 'var(--aether-warm)', hint: 'Waiting on another item' },
]
function toggleRow(v: string) {
  const next = new Set(rows.value)
  if (next.has(v)) next.delete(v)
  else next.add(v)
  rows.value = next
}

/* tone: each option is drawn on in its own tone. */
const disposition = ref('amend')
const dispositionOptions: ChipOption[] = [
  { value: 'accept', label: 'Accept', tone: 'success' },
  { value: 'amend', label: 'Amend', tone: 'warning' },
  { value: 'reject', label: 'Reject', tone: 'danger' },
]

/* command: chips that each run something, with no pressed state. A disabled one with a hint keeps its tab
   stop, so the hint saying why opens on keyboard focus. The hints open below: on a phone the row wraps,
   and a hint above the last chip lay over the chip above it. */
const ran = ref('nothing yet')
const findingOptions: ChipOption[] = [
  { value: 'material', label: 'Material', count: 2, dotColor: 'var(--aether-warm)', hint: 'Opens the first material named.' },
  { value: 'combination', label: 'Combination', count: 1, hint: 'Opens the combination named.' },
  { value: 'grade', label: 'Grade', count: 1, disabled: true, hint: 'The grade has no record of its own.' },
]
</script>

<template>
  <div class="g-ex">
    <span class="g-variant">pill: several on at once, in a Set</span>
    <Chip :options="chipOptions" :model-value="active" aria-label="Filter by kind" @toggle="toggle" />
  </div>

  <div class="g-ex" data-g-chip-opens>
    <span class="g-variant">a chip that opens a panel: aria-expanded and aria-controls in place of aria-pressed</span>
    <Chip :options="opensOptions" :model-value="opens" aria-label="Drawn over the frame" @toggle="toggleOpens" />
    <p v-if="opens.has('diagram')" id="g-chip-diagram-scale" class="g-chip-panel">Diagram scale ×1.0</p>
  </div>

  <div class="g-ex">
    <span class="g-variant">one value: one on at a time</span>
    <Chip :options="singleOptions" :model-value="single" aria-label="Scope" @toggle="single = $event" />
  </div>

  <div class="g-ex" style="min-width: 210px">
    <span class="g-variant">row: the sidebar form; two rows carry a hint, opened on hover or keyboard focus</span>
    <Chip variant="row" :options="rowOptions" :model-value="rows" aria-label="Status" hint-placement="right" @toggle="toggleRow" />
  </div>

  <div class="g-ex">
    <span class="g-variant">tone: the chosen one in its own tone</span>
    <Chip :options="dispositionOptions" :model-value="disposition" aria-label="Disposition" @toggle="disposition = $event" />
  </div>

  <div class="g-ex">
    <span class="g-variant">command: no pressed state; a disabled one keeps its hint</span>
    <Chip command :options="findingOptions" aria-label="What was found" hint-placement="bottom" @toggle="ran = $event" />
    <code class="g-ex-state">ran = {{ ran }}</code>
  </div>

  <div class="g-ex" data-g-chip-counts>
    <span class="g-variant">count first: a refusal's count chips, edged in their tone at rest</span>
    <Chip
      command
      count-first
      :options="[
        { value: 'joint', label: 'joint', count: 1, tone: 'danger' },
        { value: 'member', label: 'member', count: 1, tone: 'danger' },
      ]"
      aria-label="What the refusal names"
      @toggle="ran = $event"
    />
  </div>

  <!-- aether-chip-row: a CSS class, as aether-button-group is. Count chips, a Badge that selects nothing and the list's
       toggle share one wrap, and every line is a button tall, so a box of three lines is three lines and two gaps. -->
  <div class="g-ex" data-g-chip-row>
    <span class="g-variant">aether-chip-row: chips, a Badge and a Button on lines of the button height</span>
    <div class="aether-chip-row g-chip-row-box">
      <Chip
        command
        count-first
        :options="[{ value: 'joint', label: 'joint', count: 1, tone: 'danger' }]"
        aria-label="Joints the refusal names"
        @toggle="ran = $event"
      />
      <Chip
        command
        count-first
        :options="[{ value: 'member', label: 'member', count: 1, tone: 'danger' }]"
        aria-label="Members the refusal names"
        @toggle="ran = $event"
      />
      <Badge tone="warning">2 held</Badge>
      <Badge>4 read</Badge>
      <Button label="Show the list" />
    </div>
  </div>

  <code class="g-ex-state">
    active =[{{ [...active].join(', ') || '∅' }}] · single = "{{ single }}" · rows = [{{
      [...rows].join(', ') || '∅'
    }}]
  </code>
</template>

<style scoped>
/* The panel the diagram chip opens, a line under the chips. */
/* A narrow box, so the row wraps to lines. */
.g-chip-row-box {
  max-width: 220px;
}
.g-chip-panel {
  margin: 6px 0 0;
  font-size: 11.5px;
  color: var(--aether-ink-soft);
}
</style>
