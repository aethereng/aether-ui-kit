<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import FilterRail from '@aether/ui-kit/controls/filter-rail'
import type { FilterGroup } from '@aether/ui-kit/controls/core'

/* Grouping and selection are pure data; the rail renders one Chip row per group and wires
   toggle/clear mechanically. Both orientations below share ONE state object, which is why
   toggling either updates both; they are two views of the same filter, not two filters. */
const groups = ref<FilterGroup[]>([
  {
    key: 'type',
    label: 'Type',
    selected: new Set<string>(),
    options: [
      { value: 'fact', label: 'Fact', count: 6, dotColor: 'var(--aether-cool)' },
      { value: 'idea', label: 'Idea', count: 3, dotColor: 'var(--aether-warm)' },
      { value: 'risk', label: 'Risk', count: 2 },
    ],
  },
  {
    key: 'status',
    label: 'Status',
    selected: new Set<string>(),
    options: [
      { value: 'open', label: 'Open', count: 4 },
      { value: 'done', label: 'Done', count: 7 },
    ],
  },
])

/* The items the rail filters, so "N hidden" can count what the filter hides. The counts on the
   chips above are these items, counted. */
const notes = [
  ...['open', 'open', 'done', 'done', 'done', 'done'].map((status) => ({ type: 'fact', status })),
  ...['open', 'done', 'done'].map((status) => ({ type: 'idea', status })),
  ...['open', 'done'].map((status) => ({ type: 'risk', status })),
] as Record<string, string>[]

/* Shown as "N hidden" when non-zero; the rail reports what the filter is costing you. A group
   with nothing on hides nothing. */
const hidden = ref(0)
function countHidden() {
  return notes.filter((n) => groups.value.some((g) => g.selected.size > 0 && !g.selected.has(n[g.key]!))).length
}

function onToggle(groupKey: string, value: string) {
  const g = groups.value.find((x) => x.key === groupKey)
  if (!g) return
  const next = new Set(g.selected)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  g.selected = next
  hidden.value = countHidden()
}

function onClear() {
  groups.value.forEach((g) => (g.selected = new Set()))
  hidden.value = 0
}
</script>

<template>
  <div class="g-ex g-ex--full">
    <span class="g-variant">vertical: a sidebar</span>
    <FilterRail :groups="groups" :hidden-count="hidden" @toggle="onToggle" @clear="onClear" />
  </div>

  <div class="g-ex g-ex--full">
    <span class="g-variant">horizontal: a header bar, the same state</span>
    <FilterRail
      :groups="groups"
      :hidden-count="hidden"
      orientation="horizontal"
      @toggle="onToggle"
      @clear="onClear"
    />
  </div>

  <code class="g-ex-state">
    active = {{ groups.flatMap((g) => [...g.selected]).join(', ') || '∅' }} · hidden = {{ hidden }}
  </code>
</template>
