<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { computed, ref, useTemplateRef } from 'vue'
import Listbox from '@aether/ui-kit/controls/listbox'
import SearchField from '@aether/ui-kit/controls/search-field'
import type { SelectGroup } from '@aether/ui-kit/controls/core'

const section = ref<string | null>('IPE 300')
const query = ref('')

/* A catalogue in families, each family a group under its heading. The arrows move along it without
   choosing; Enter, Space or a click chooses. */
const sizes = (family: string, list: number[]) => list.map((n) => ({ value: `${family} ${n}`, label: `${family} ${n}` }))
const catalogue: SelectGroup[] = [
  { label: 'IPE', options: sizes('IPE', [160, 180, 200, 220, 240, 270, 300, 330, 360, 400]) },
  { label: 'HEA', options: sizes('HEA', [140, 160, 180, 200, 220, 240, 260, 280, 300]) },
  {
    label: 'Parametric',
    options: [
      { value: 'rect', label: 'Rectangle', subtitle: 'b × h' },
      { value: 'circle', label: 'Circle', subtitle: 'd' },
      { value: 'tube', label: 'Tube', subtitle: 'd × t', disabled: true },
    ],
  },
]

/* The filter is the page's: a SearchField above the list narrows the groups it passes. Spaces and
   case are ignored, so 'ipe3' finds 'IPE 300'. */
const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '')
const shown = computed(() =>
  catalogue
    .map((g) => ({ ...g, options: g.options.filter((o) => squash(o.label).includes(squash(query.value))) }))
    .filter((g) => g.options.length > 0),
)

/* focus() is exposed, so the filter's Down arrow can go into the list. */
const list = useTemplateRef<InstanceType<typeof Listbox>>('list')
</script>

<template>
  <div class="g-ex g-ex--full g-lb">
    <span class="g-variant">a filtered catalogue in groups; Down in the filter goes into the list</span>
    <SearchField v-model="query" placeholder="Filter sections" aria-label="Filter the sections" @keydown.down.prevent="list?.focus()" />
    <Listbox ref="list" v-model="section" :groups="shown" aria-label="Sections" :rows="7" />
    <code class="g-ex-state">section = {{ section ?? 'none' }}</code>
  </div>

  <div class="g-ex g-ex--full g-lb">
    <span class="g-variant">disabled</span>
    <Listbox :model-value="section" :groups="catalogue.slice(0, 1)" aria-label="Sections, disabled" :rows="3" disabled />
  </div>
</template>

<style scoped>
/* A width only: the spacing is the gallery's one rule. */
.g-lb {
  max-width: 340px;
}
</style>
