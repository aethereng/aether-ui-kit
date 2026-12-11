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

/* A menu of places: each item a link with a second line saying what is there. Enter follows the
   link; the line is read as the item's description. A disabled link has no href. */
const places: MenuItem[] = [
  {
    id: 'apg',
    label: 'Menu button pattern',
    line: 'The keyboard model this menu follows',
    href: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/',
    target: '_blank',
    rel: 'noopener',
  },
  {
    id: 'popover',
    label: 'The popover attribute',
    line: 'How the surface reaches the top layer and closes on a press outside',
    href: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover',
    target: '_blank',
    rel: 'noopener',
  },
  { id: 'guide', label: 'Guide', line: 'Not written yet', href: 'guide.html', disabled: true },
]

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
      <span class="g-variant">Items that are links, each with a second line</span>
      <div class="g-ex-row">
        <Menu :items="places" label="Documentation" @select="onSelect" />
      </div>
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

