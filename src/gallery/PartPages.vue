<script setup lang="ts">
/* The gallery pages of the parts added after App.vue passed 1,000 lines. App.vue hands every part
 * it has no branch for to this module, so a new part's page is a branch here and App.vue does not
 * grow. gallery-api.test reads both files for each part's branch. */
import GSection from './GSection.vue'
import type { CompMeta } from './meta'
import FileDropExample from './examples/FileDropExample.vue'
import FileDropExampleSrc from './examples/FileDropExample.vue?raw'
import TabsExample from './examples/TabsExample.vue'
import TabsExampleSrc from './examples/TabsExample.vue?raw'
import MovablePointExample from './examples/MovablePointExample.vue'
import MovablePointExampleSrc from './examples/MovablePointExample.vue?raw'
import SidePaneExample from './examples/SidePaneExample.vue'
import SidePaneExampleSrc from './examples/SidePaneExample.vue?raw'
import AnimatedFigureExample from './examples/AnimatedFigureExample.vue'
import AnimatedFigureExampleSrc from './examples/AnimatedFigureExample.vue?raw'

defineProps<{ c: CompMeta }>()
</script>

<template>
  <GSection v-if="c.id === 'file-drop'" :meta="c" :source="FileDropExampleSrc">
    <FileDropExample />
  </GSection>
  <GSection v-else-if="c.id === 'tabs'" :meta="c" :source="TabsExampleSrc">
    <TabsExample />
  </GSection>
  <GSection v-else-if="c.id === 'movable-point'" :meta="c" :source="MovablePointExampleSrc">
    <MovablePointExample />
  </GSection>
  <GSection v-else-if="c.id === 'side-pane'" :meta="c" :source="SidePaneExampleSrc">
    <SidePaneExample />
  </GSection>
  <GSection v-else-if="c.id === 'animated-figure'" :meta="c" :source="AnimatedFigureExampleSrc">
    <AnimatedFigureExample />
  </GSection>
</template>
