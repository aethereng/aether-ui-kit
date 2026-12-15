<script setup lang="ts">
/* A static status marker. Deliberately NOT a Chip: Chip is a <button> with click, disabled and an
 * emit, and you cannot prop your way out of button semantics: a marker that announces itself as a
 * control is worse than a wrong colour. This is a <span> and it does nothing.
 *
 * The kit maps tone -> pixels. It does NOT map domain -> tone. A caller with `singular`,
 * `stabilized` or `verified` resolves those to a tone itself, exactly as it resolves a unit before
 * handing over a `suffix`: `singular` means something in a stiffness matrix and nothing in a design
 * system.
 *
 * No icon, no count, no close, no size axis. Each of those has a real component behind it already
 * or no call site yet. */

withDefaults(
  defineProps<{
    /** neutral is the default and the quiet one; the three semantic tones are meant to be seen. */
    tone?: 'neutral' | 'success' | 'warning' | 'danger'
    /** A leading dot that pulses, for a state that is running now, such as playing. It is drawn and not read: the
     *  badge's words say what is live. With reduced motion the dot stands still. */
    live?: boolean
    /** No ground and no edge: the words stand on the page in the tone's colour, drawn toward the ink so they read on the
     *  surface and the panel. Neutral words are the ink-soft; with `live` they and the dot are the info tone. */
    bare?: boolean
    /** A leading dot that stands still, in the colour `live` gives its dot, with no ring: a state that holds, such as a
     *  finding beside a record. It is drawn and not read, as the live dot is. `live` takes its place where both are set. */
    dot?: boolean
    /** The dot's own tone, live or still, where it differs from the badge's: a warning dot on a neutral badge. Unset, a
     *  neutral badge's dot is the info tone and a toned badge's dot its words' colour. The words keep the badge's tone. */
    dotTone?: 'info' | 'success' | 'warning' | 'danger'
    /** Lets the words break onto more lines where the badge's box is narrower than they are; by default they keep to one. */
    wrap?: boolean
    /** The tone drawn as an edge round words in the ink, on the tone's wash, where a fill would be too loud: a refusal
     *  beside the box it refuses. Neutral keeps its own edge and ground, its words in the ink. `bare` takes its place
     *  where both are set. */
    edged?: boolean
  }>(),
  { tone: 'neutral', live: false, bare: false, dot: false, dotTone: undefined, wrap: false, edged: false },
)

/** A dot's own tone, set on the dot, where the badge's rules would give it the info tone or the words' colour. */
const dotStyle = (tone: string | undefined) => (tone ? { '--aether-badge-live': `var(--aether-tone-${tone})` } : undefined)

/* No role="status". Most badges are static, and a live region on a count that never changes makes a
   screen reader announce furniture. A caller whose badge DOES change (a result landing)
   owns that, by wrapping it in its own live region where it knows the update is worth speaking. */
</script>

<template>
  <span
    :class="[
      'aether-badge',
      'aether-badge--' + tone,
      {
        'aether-badge--live': live || dot,
        'aether-badge--bare': bare,
        'aether-badge--wrap': wrap,
        'aether-badge--dot-toned': dotTone,
        'aether-badge--edged': edged && !bare,
      },
    ]"
    ><span v-if="live" class="aether-badge__live" :style="dotStyle(dotTone)" aria-hidden="true"></span
    ><span v-else-if="dot" class="aether-badge__live aether-badge__dot" :style="dotStyle(dotTone)" aria-hidden="true"></span><slot
  /></span>
</template>

<style scoped>
/* Filled, and that is a contrast decision.

   A tonal badge (tone-coloured text on the page's own ground) cannot be made to pass. Measured
   against the shipped palette, `--aether-warm` on `--aether-panel` is 3.83, under the 4.5 floor,
   and tinting the background toward the text colour only makes it worse. Painting its own ground
   fixes it by construction: the ratio becomes tone-vs-`--aether-warm-ink`, which no longer depends
   on what the badge is sitting on. That is also the answer to the same badge shipping into two host
   palettes with different surfaces: there is nothing left for the surface to break.

   `--aether-warm-ink` rather than a literal white for the same reason it exists on the filled Button:
   a host inverting these tones for a dark theme moves the foreground with them. */
.aether-badge {
  display: inline-flex;
  align-items: center;
  border: 1px solid transparent;
  border-radius: var(--aether-radius-pill);
  padding: 1px 8px;
  font: inherit;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.02em;
  line-height: 1.6;
  white-space: nowrap;
  /* A marker is not a selection. */
  user-select: none;
}

/* Neutral stays quiet: it is the one that appears six-in-a-row, and six filled pills read as six
   alarms. Panel + ink-soft measures 6.21, so quiet is not the same as unreadable. */
.aether-badge--neutral {
  background: var(--aether-panel);
  border-color: var(--aether-line-strong);
  color: var(--aether-ink-soft);
}
.aether-badge--success {
  background: var(--aether-ok);
  color: var(--aether-warm-ink);
}
.aether-badge--warning {
  background: var(--aether-tone-warning);
  color: var(--aether-warm-ink);
}
.aether-badge--danger {
  background: var(--aether-tone-danger);
  color: var(--aether-warm-ink);
}
/* EDGED: the tone as the edge, its wash as the ground, the words in the ink, as a danger Callout draws its notice. The
   words stand on the wash laid on the page, which the ink clears as it clears the page; the edge is the tone itself, as
   a refused field's edge is. */
.aether-badge--edged {
  color: var(--aether-ink);
}
.aether-badge--edged.aether-badge--success {
  background: var(--aether-tone-success-wash);
  border-color: var(--aether-tone-success);
}
.aether-badge--edged.aether-badge--warning {
  background: var(--aether-tone-warning-wash);
  border-color: var(--aether-tone-warning);
}
.aether-badge--edged.aether-badge--danger {
  background: var(--aether-tone-danger-wash);
  border-color: var(--aether-tone-danger);
}

/* LIVE: a 6px dot with a ring of its own colour, the ring breathing out and back. On the quiet neutral ground the dot is
   the info tone, so it reads as live beside a row of plain counts; on a filled tone it takes the badge's words' colour,
   which already clears the fill. */
.aether-badge--live {
  gap: 6px;
  --aether-badge-live: currentColor;
}
.aether-badge--neutral.aether-badge--live {
  --aether-badge-live: var(--aether-tone-info);
}
.aether-badge__live {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--aether-badge-live);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--aether-badge-live) 18%, transparent);
  animation: aether-badge-live 1.6s ease-in-out infinite;
}
@keyframes aether-badge-live {
  50% {
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--aether-badge-live) 45%, transparent);
  }
}
@media (prefers-reduced-motion: reduce) {
  .aether-badge__live {
    animation: none;
  }
}
/* The still dot: the live dot's size and colour, with no ring and no breath. */
.aether-badge__dot {
  box-shadow: none;
  animation: none;
}
/* Words that break where the box is narrow, the dot on their first line. */
.aether-badge--wrap {
  white-space: normal;
  align-items: baseline;
}
.aether-badge--wrap .aether-badge__live {
  align-self: flex-start;
  margin-top: calc((1.6em - 6px) / 2);
}

/* BARE: the words and the dot with no pill. With no ground of its own the badge's words are measured against the page,
   where a tone at full strength can fall under 4.5 (the light palette's warm measures 3.83 on the panel), so the words
   take `--aether-badge-bare-share` of the tone and the rest in ink: 80% by default, and 100% in a theme whose tones clear
   4.5 at full strength (contrast.test.ts reads the share in each theme). The dot keeps the tone itself. */
.aether-badge--bare {
  --aether-badge-tone: var(--aether-ink-soft);
  background: none;
  border-color: transparent;
  padding: 0;
  font-weight: var(--aether-weight-strong);
  letter-spacing: normal;
  color: color-mix(in srgb, var(--aether-badge-tone) var(--aether-badge-bare-share), var(--aether-ink));
}
.aether-badge--bare.aether-badge--success {
  --aether-badge-tone: var(--aether-tone-success);
}
.aether-badge--bare.aether-badge--warning {
  --aether-badge-tone: var(--aether-tone-warning);
}
.aether-badge--bare.aether-badge--danger {
  --aether-badge-tone: var(--aether-tone-danger);
}
.aether-badge--bare.aether-badge--neutral.aether-badge--live {
  --aether-badge-tone: var(--aether-tone-info);
}
.aether-badge--bare.aether-badge--live {
  --aether-badge-live: var(--aether-badge-tone);
}
/* DOT TONE: the dot takes its tone on itself (the template sets --aether-badge-live there), so a bare neutral badge's
   words stay the ink-soft beside it rather than taking the info tone a neutral dot would give them. */
.aether-badge--bare.aether-badge--neutral.aether-badge--dot-toned {
  --aether-badge-tone: var(--aether-ink-soft);
}
</style>
