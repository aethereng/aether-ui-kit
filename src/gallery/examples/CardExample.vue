<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import Card from '@aether/ui-kit/controls/card'
import Badge from '@aether/ui-kit/controls/badge'
</script>

<template>
  <div class="g-ex g-ex--full g-card-col">
    <Card>
      <div class="g-card-cap">Reactor 3</div>
      <div class="g-card-figs">
        <span><b>42.6</b> °C</span>
        <span><b>1.8</b> bar</span>
        <span><b>2.4</b> L/min</span>
      </div>
    </Card>

    <!-- Static, deliberately: a clickable card differs in INTERACTION, so in this kit it would be a
         separate component, and would bring click, disabled, selected and a keyboard contract in
         behind it. -->
    <Card>
      <div class="g-card-cap">Run 214</div>
      <div class="g-card-row">
        <Badge tone="success">142 passed</Badge>
        <Badge tone="warning">6 to review</Badge>
        <Badge tone="danger">1 failed</Badge>
      </div>
    </Card>

    <!-- accent: a rule of a tone down the start edge, a notice set among cards. dashed: the place a file is dropped. -->
    <Card accent="warning" data-g-card-accent>
      <div class="g-card-cap">Notice</div>
      <p class="g-card-line">Six readings wait for a review before the run closes.</p>
    </Card>
    <Card dashed data-g-card-dashed>
      <div class="g-card-cap">Readings</div>
      <p class="g-card-line">Drop a file of readings here, one per row.</p>
    </Card>

    <!-- MathML, drawn by the browser: the card keeps the fraction at the line's size. -->
    <Card>
      <div class="g-card-cap">Share</div>
      <p class="g-card-line">
        Each part is
        <math>
          <mfrac>
            <mi>w</mi>
            <mi>n</mi>
          </mfrac>
        </math>
        of the whole.
      </p>
    </Card>
  </div>
</template>

<style scoped>
/* A width only, and cards that take it: the spacing between them is the gallery's one rule. */
.g-card-col {
  max-width: 320px;
  align-items: stretch;
}
.g-card-cap {
  font-size: 11.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--aether-ink-soft);
  margin-bottom: 5px;
}
.g-card-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
/* Tabular figures so three readings line up as a row of numbers. */
.g-card-figs {
  display: flex;
  gap: 14px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--aether-ink-soft);
}
.g-card-line {
  margin: 0;
  font-size: 13px;
}
.g-card-figs b {
  color: var(--aether-ink);
  font-weight: 650;
}
</style>
