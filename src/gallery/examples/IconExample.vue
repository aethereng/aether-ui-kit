<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import Icon from '@aether/ui-kit/controls/icon'
import Button from '@aether/ui-kit/controls/button'
/* The app's own icon set, as path strings: the kit ships none, and imports only what it is handed. */
import { mdiAlertCircleOutline, mdiContentSave, mdiMagnify } from '@mdi/js'
</script>

<template>
  <div class="g-ex g-ex--tile">
    <span class="g-variant">beside words: 1em, the size of the line, and no label, since the words name it</span>
    <span class="g-icon-line"><Icon :path="mdiAlertCircleOutline" /> 3 checks to review</span>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">in a Button's #icon slot: the button's size and colour</span>
    <Button label="Save" tone="primary">
      <template #icon><Icon :path="mdiContentSave" /></template>
    </Button>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">size: a number is pixels, here 24 and 32</span>
    <div class="g-ex-row">
      <Icon :path="mdiMagnify" :size="24" />
      <Icon :path="mdiMagnify" :size="32" />
    </div>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">label: an image with a name, where nothing beside it says what it is</span>
    <Icon :path="mdiAlertCircleOutline" :size="24" label="Needs review" />
  </div>
</template>

<style scoped>
.g-icon-line {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
</style>
