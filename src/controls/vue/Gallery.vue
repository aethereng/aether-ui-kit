<script setup lang="ts">
/* A gallery of samples: one section per family, each a heading and a grid of cards, a card a button
 * with a picture, a title, a line and a foot.
 *
 * The page around it stays the app's: its head, whether it scrolls as a page or as a layer, what closes
 * it, and any way in that is not a sample. So does the data. The app gives `picture` as the address for
 * the theme in force, and it is told which item was opened.
 *
 * THE CARD IS THE LIST ITEM AND THE BUTTON IS INSIDE IT, so a `note` can sit beside the button as plain
 * text a reader can select, and a card's chips beside it as buttons of their own: a button inside a
 * button is not valid markup. The button's box is stretched over the whole card, so a press between the
 * chips still opens the item; the chips and the note stand above it. The inner parts carry
 * `aether-gallery__*` classes for an app that sets a card differently, and the picture stands on
 * `--aether-gallery-ground`, the colour it was taken on.
 *
 * A COMPACT SECTION is the same list of buttons drawn as tiles: a family that says `compact`. It is a look
 * here and not a part of its own because a tile is pressed to open its item, as a card is. */
import { computed, useId } from 'vue'
import { gallerySections, type GalleryFamily, type GalleryItem } from '../core/gallery'
import Chip from './Chip.vue'
import Icon from './Icon.vue'

const props = defineProps<{
  /** The sections, in their order. A family with no items is left out. */
  families: readonly GalleryFamily[]
  items: readonly GalleryItem[]
  /** A press on a card with chips opens its first chip: the press reports `chip` with that chip's value in place of
   *  `open`, and while the pointer is on the card and on none of its chips the first chip is drawn filled, the one the
   *  press opens. A card with no chips, or whose first chip is disabled, still reports `open`. Default false. */
  firstChipOpens?: boolean
}>()

const emit = defineEmits<{
  open: [id: string]
  /** A chip on a card was pressed: the item's id and the chip's value. */
  chip: [id: string, chip: string]
}>()

defineSlots<{
  /** A compact tile's drawing, for an item with no `icon`: the app's own small SVG, drawn on the tile's ground. */
  drawing?: (props: { item: GalleryItem }) => unknown
}>()

const uid = useId()
const sections = computed(() => gallerySections(props.families, props.items))

/** A press on a full card: its first chip where that is what the press opens, otherwise the card. */
function press(c: GalleryItem) {
  const first = c.chips?.[0]
  if (props.firstChipOpens && first && !first.disabled) emit('chip', c.id, first.value)
  else emit('open', c.id)
}
</script>

<template>
  <div :class="['aether-gallery', { 'aether-gallery--first-chip': firstChipOpens }]">
    <section v-for="s in sections" :key="s.id" class="aether-gallery__family" :aria-labelledby="`${uid}-${s.id}`" :data-family="s.id">
      <div class="aether-gallery__head">
        <h3 :id="`${uid}-${s.id}`" class="aether-gallery__heading">{{ s.title }}</h3>
        <p v-if="s.line" class="aether-gallery__line">{{ s.line }}</p>
      </div>
      <ul v-if="s.compact" class="aether-gallery__grid aether-gallery__grid--compact">
        <li
          v-for="c in s.items"
          :key="c.id"
          class="aether-gallery__card aether-gallery__card--compact"
          :style="{ '--place': c.place }"
          :data-card="c.id"
        >
          <button type="button" class="aether-gallery__open aether-gallery__tile" @click="$emit('open', c.id)">
            <span v-if="c.icon || $slots.drawing" class="aether-gallery__drawing">
              <Icon v-if="c.icon" :path="c.icon" class="aether-gallery__tile-icon" />
              <slot v-else name="drawing" :item="c" />
            </span>
            <span class="aether-gallery__title aether-gallery__tile-title">{{ c.title }}</span>
          </button>
        </li>
      </ul>
      <ul v-else class="aether-gallery__grid">
        <li v-for="c in s.items" :key="c.id" class="aether-gallery__card" :style="{ '--place': c.place }" :data-card="c.id">
          <button type="button" class="aether-gallery__open" @click="press(c)">
            <span v-if="c.picture" class="aether-gallery__media">
              <img class="aether-gallery__picture" :src="c.picture" alt="" width="800" height="500" loading="lazy" decoding="async" />
            </span>
            <span v-else-if="c.icon" class="aether-gallery__media aether-gallery__media--icon">
              <Icon :path="c.icon" class="aether-gallery__icon" />
            </span>
            <span class="aether-gallery__body">
              <span class="aether-gallery__title">{{ c.title }}</span>
              <span v-if="c.line" class="aether-gallery__text">{{ c.line }}</span>
              <span v-if="c.foot" class="aether-gallery__foot" data-card-foot>
                <Icon v-if="c.footIcon" :path="c.footIcon" class="aether-gallery__foot-icon" />
                <span>{{ c.foot }}</span>
              </span>
            </span>
          </button>
          <!-- A group named by the card's title, so a chip reached by Tab is heard with the card it belongs to. -->
          <Chip
            v-if="c.chips?.length"
            class="aether-gallery__chips"
            role="group"
            command
            :aria-label="c.title"
            :options="c.chips"
            data-card-chips
            @toggle="$emit('chip', c.id, $event)"
          />
          <p v-if="c.note" class="aether-gallery__note" data-card-note>
            <strong>{{ c.note.label }}.</strong> {{ c.note.text }}
          </p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.aether-gallery__family {
  margin-top: 30px;
}
.aether-gallery__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  margin-bottom: 14px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--aether-line);
}
.aether-gallery__heading {
  margin: 0;
  font-size: var(--aether-text-sm);
  font-weight: var(--aether-weight-strong);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--aether-faint);
}
.aether-gallery__line {
  margin: 0;
  font-size: 0.84rem;
  color: var(--aether-faint);
}
.aether-gallery__grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}
.aether-gallery__card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  border: 1px solid var(--aether-line);
  background: var(--aether-surface);
  overflow: hidden;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}
/* The keyboard's lift. `:focus-within` also matched after a tap, which focuses the card's button, so on
   a touch screen the card stayed lifted once the finger was gone. A chip the keyboard reaches lifts its
   card too. The edge and a ring of its wash in the cool accent mark the card a press would open. */
.aether-gallery__card:has(:focus-visible) {
  transform: translateY(-3px);
  border-color: var(--aether-cool);
  box-shadow:
    0 0 0 3px var(--aether-cool-wash),
    var(--aether-shadow-hover);
}
@media (hover: hover) {
  .aether-gallery__card:hover {
    transform: translateY(-3px);
    border-color: var(--aether-cool);
    box-shadow:
      0 0 0 3px var(--aether-cool-wash),
      var(--aether-shadow-hover);
  }
}
.aether-gallery__open {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  width: 100%;
  padding: 0;
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;
  border: 0;
  background: none;
}
.aether-gallery__open:focus-visible {
  outline: 2px solid var(--aether-cool-soft);
  outline-offset: -2px;
}
/* The button's box over the whole card, so a press beside the chips or below the foot opens the item. */
.aether-gallery__open::after {
  content: '';
  position: absolute;
  inset: 0;
}
/* box-sizing is stated because the ratio holds its border, and the kit ships no global reset. */
.aether-gallery__media {
  box-sizing: border-box;
  display: block;
  aspect-ratio: 8 / 5;
  overflow: hidden;
  background: var(--aether-gallery-ground);
  border-bottom: 1px solid var(--aether-line);
}
.aether-gallery__media--icon {
  display: grid;
  place-items: center;
}
.aether-gallery__icon {
  font-size: 56px;
  color: var(--aether-warm);
}
.aether-gallery__picture {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.aether-gallery__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px 14px;
}
.aether-gallery__title {
  font-weight: 600;
  font-size: 0.98rem;
  line-height: 1.3;
}
.aether-gallery__text {
  font-size: 0.84rem;
  line-height: 1.45;
}
/* pushed to the card's foot, so the rows of a section line up */
.aether-gallery__foot {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: auto;
  padding-top: 6px;
  font-family: var(--aether-font-mono);
  font-size: 0.76rem;
  line-height: 1.4;
  color: var(--aether-faint);
}
/* On the middle of the foot's first line: the icon is 1em and the line 1.4em, so it stands 0.2em down.
   The foot starts its items at the top so a foot that wraps keeps its icon on its first line. */
.aether-gallery__foot-icon {
  flex: none;
  margin-top: 0.2em;
}
/* A card's chips, under its line and above the stretched button. Quiet while the card rests, as plain
   words in a ring; raised with the card on hover and on keyboard focus, on the surface with a shadow; and
   the chip under the pointer or the keyboard filled with the selection colour, the one a press would
   take. Under touch there is no hover, so the chips stay in their resting look, which shows them. */
/* The row lets a press through to the card's button, and only its chips take one. */
.aether-gallery__chips {
  position: relative;
  padding: 0 14px 14px;
  pointer-events: none;
}
.aether-gallery__chips :deep(.aether-chip) {
  pointer-events: auto;
}
.aether-gallery__card:has(.aether-gallery__chips) .aether-gallery__body {
  padding-bottom: 10px;
}
.aether-gallery__chips :deep(.aether-chip) {
  background: transparent;
  box-shadow: none;
  color: var(--aether-faint);
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;
}
.aether-gallery__card:has(:focus-visible) .aether-gallery__chips :deep(.aether-chip) {
  background: var(--aether-surface);
  border-color: var(--aether-ink-soft);
  color: var(--aether-ink);
  box-shadow: var(--aether-shadow-hover);
}
@media (hover: hover) {
  .aether-gallery__card:hover .aether-gallery__chips :deep(.aether-chip) {
    background: var(--aether-surface);
    border-color: var(--aether-ink-soft);
    color: var(--aether-ink);
    box-shadow: var(--aether-shadow-hover);
  }
  .aether-gallery__chips :deep(.aether-chip:hover:not(:disabled):not([aria-disabled='true'])) {
    background: var(--aether-selected);
    border-color: var(--aether-selected);
    color: var(--aether-surface);
  }
  /* Where a press opens the first chip, the card's hover fills that chip, until the pointer is on a chip of its own. A
     hinted chip stands in the Tooltip's anchor, the group's first child then. */
  .aether-gallery--first-chip .aether-gallery__card:hover:not(:has(.aether-chip:hover)) .aether-gallery__chips > :deep(.aether-chip:first-child:not(:disabled)),
  .aether-gallery--first-chip .aether-gallery__card:hover:not(:has(.aether-chip:hover)) .aether-gallery__chips > :deep(:first-child > .aether-chip:not(:disabled)) {
    background: var(--aether-selected);
    border-color: var(--aether-selected);
    color: var(--aether-surface);
  }
}
.aether-gallery__chips :deep(.aether-chip:focus-visible:not(:disabled):not([aria-disabled='true'])) {
  background: var(--aether-selected);
  border-color: var(--aether-selected);
  color: var(--aether-surface);
}
.aether-gallery__note {
  position: relative;
  margin: 0;
  padding: 10px 14px 14px;
  border-top: 1px solid var(--aether-line);
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--aether-faint);
}
.aether-gallery__note strong {
  color: var(--aether-ink);
  font-weight: 600;
}
/* A compact section: tiles sharing one row, which wraps only when a tile would fall under 100px. A tile
   wide enough draws its drawing on the picture's ground beside its title; one narrower than the two need
   side by side draws the drawing over the title, so six tiles keep one row in a narrow column. */
.aether-gallery__grid--compact {
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 12px;
}
.aether-gallery__card--compact {
  container-type: inline-size;
}
.aether-gallery__tile {
  box-sizing: border-box;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 8px 12px 8px 8px;
}
.aether-gallery__drawing {
  flex: none;
  display: grid;
  place-items: center;
  width: 60px;
  height: 46px;
  border-radius: 8px;
  background: var(--aether-gallery-ground);
  color: var(--aether-ink);
}
.aether-gallery__tile-icon {
  font-size: 28px;
}
.aether-gallery__tile-title {
  font-size: 0.84rem;
}
@container (max-width: 167.98px) {
  .aether-gallery__tile {
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    min-height: 84px;
    padding: 10px 6px;
    text-align: center;
  }
  .aether-gallery__drawing {
    width: auto;
    height: 36px;
    background: none;
  }
}
/* On arrival each card rises into place in turn. `backwards` holds a card at the keyframe it rises from
   while it waits its turn and lets go at the end: `both` would hold the last keyframe's transform for
   good, and an animation's value outranks the lift a card takes on hover. */
@keyframes aether-gallery-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .aether-gallery__card {
    animation: aether-gallery-rise 0.45s ease backwards;
    animation-delay: calc(var(--place, 0) * 35ms);
  }
}
@media (prefers-reduced-motion: reduce) {
  .aether-gallery__card,
  .aether-gallery__chips :deep(.aether-chip) {
    transition: none;
  }
  .aether-gallery__card:has(:focus-visible) {
    transform: none;
  }
  @media (hover: hover) {
    .aether-gallery__card:hover {
      transform: none;
    }
  }
}
/* A phone keeps one column, with the pictures cut to 16:9 so a screen shows more of the list. The line
   is never cut. Compact tiles go three to a row, which at a phone's width draws each drawing over its title. */
@media (max-width: 719.98px) {
  .aether-gallery__grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .aether-gallery__media {
    aspect-ratio: 16 / 9;
  }
  .aether-gallery__grid--compact {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
}
</style>
