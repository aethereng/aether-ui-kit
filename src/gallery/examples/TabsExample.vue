<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Tabs from '@aether/ui-kit/controls/tabs'
import Button from '@aether/ui-kit/controls/button'

/* A detail pane: a file and the agent, the agent's tab counting the messages waiting, and an action at the
   end of the strip (in an app, the pane's close button). Both panes stay mounted, so the chat keeps its scroll while the file shows. */
const pane = ref('file')
const waiting = ref(3)

/* Tabs that take their words' width, one of them not open yet. */
const view = ref('loads')
const views = [
  { id: 'loads', label: 'Loads' },
  { id: 'members', label: 'Members' },
  { id: 'checks', label: 'Checks', disabled: true },
]
</script>

<template>
  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">fill, a count, and an action at the end</span>
    <Tabs
      v-model="pane"
      label="Detail"
      style="align-self: stretch"
      fill
      :tabs="[
        { id: 'file', label: 'File' },
        { id: 'chat', label: 'Agent', count: waiting },
      ]"
    >
      <template #default>
        <p v-show="pane === 'file'" class="g-tabs-pane">The selected file's outline.</p>
        <p v-show="pane === 'chat'" class="g-tabs-pane">The agent, {{ waiting }} messages waiting.</p>
      </template>
      <template #end>
        <Button variant="quiet" size="small" label="Mark read" @click="waiting = 0" />
      </template>
    </Tabs>
    <code class="g-ex-state">v-model = {{ pane }}</code>
  </div>

  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">tabs at their words' width, one disabled</span>
    <Tabs v-slot="{ tab }" v-model="view" label="Model" :tabs="views" style="align-self: stretch">
      <p class="g-tabs-pane">The {{ tab }} of the model.</p>
    </Tabs>
  </div>
</template>

<style scoped>
.g-tabs-pane {
  margin: 0;
  padding: 12px 4px;
  font-size: var(--aether-control-font-size);
  color: var(--aether-ink);
}
</style>
