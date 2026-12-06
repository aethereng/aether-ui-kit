<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Button from '@aether/ui-kit/controls/button'
import Menu from '@aether/ui-kit/controls/menu'
import RadioGroup from '@aether/ui-kit/controls/radio-group'
import type { MenuItem, RadioOption } from '@aether/ui-kit/controls/core'

const dirty = ref(false)

/* Items are DATA, and `disabled` is the caller's judgement; the kit never decides that "Save as"
   is unavailable, it just renders and skips it. Arrow keys pass over a disabled row rather than
   landing on it, which is the difference between a menu and a list of buttons. */
const items = ref<MenuItem[]>([
  { id: 'new', label: 'New model' },
  { id: 'open', label: 'Open…' },
  { id: 'sep1', label: '', separator: true },
  { id: 'save', label: 'Save' },
  { id: 'saveas', label: 'Save as…', disabled: true },
  { id: 'sep2', label: '', separator: true },
  { id: 'export', label: 'Export CSV' },
])

const last = ref<string | null>(null)
function onSelect(id: string) {
  last.value = id
  if (id === 'save') dirty.value = false
}

/* A toolbar: the menu's trigger, a joined RadioGroup and Buttons draw at one height. */
const view = ref('plan')
const views: RadioOption[] = [
  { value: 'plan', label: 'Plan' },
  { value: 'section', label: 'Section' },
  { value: '3d', label: '3D' },
]
</script>

<template>
  <div class="g-ex">
    <div class="g-ex-row">
      <!-- Try the keyboard: Down opens onto the first item, Up onto the last, typing jumps by label
           and repeating a letter cycles through matches, Home/End reach the ends, Escape closes and
           returns focus here, Tab closes and moves on. All of that is controls/core/menu.ts. -->
      <Menu :items="items" label="File" @select="onSelect" />

      <Menu :items="items" label="Aligned right" align="end" @select="onSelect" />

      <code class="g-ex-state">last selected = {{ last ?? '∅' }}</code>
    </div>

    <div class="g-field">
      <span class="g-variant">In a toolbar, as tall as the RadioGroup and Buttons beside it</span>
      <div class="g-ex-row">
        <Menu :items="items" label="File" @select="onSelect" />
        <RadioGroup v-model="view" variant="joined" :options="views" aria-label="View" />
        <Button label="Fit" />
        <Button label="Zoom to selection" label-hidden title="Zoom to selection">
          <template #icon>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5 14 14" />
            </svg>
          </template>
        </Button>
      </div>
    </div>
  </div>
</template>

