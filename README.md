<div align="center">

# @aether/ui-kit

**Component cores for engineering interfaces**: the mechanics in plain TypeScript, with a thin Vue wrapper on top.

[![Gallery](https://img.shields.io/badge/gallery-live-2F6F6B?style=flat-square)](https://aethereng.github.io/aether-ui-kit/)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](LICENSE)
[![Runtime deps](https://img.shields.io/badge/runtime%20deps-0-A9591B?style=flat-square)](package.json)
[![Deploy gallery](https://github.com/aethereng/aether-ui-kit/actions/workflows/deploy-gallery.yml/badge.svg)](https://github.com/aethereng/aether-ui-kit/actions/workflows/deploy-gallery.yml)

### → **[See the components, live](https://aethereng.github.io/aether-ui-kit/)** ←

</div>

---

Built at [Aether Engineering](https://aethereng.com) for our own tools, and, `Checkbox` apart, **extracted from them**. It is open because the problems it solves are not proprietary: a Gantt that emits day indices instead of dates, a player that refuses to let two writers touch one playhead, a filter rail whose grouping is data.

**Status: `0.x`.** The API still moves, and this has not been through an external review. Pin a tag.

---

## The shape

The components that carry real logic are two pieces:

```
src/viz/core/gantt.ts     ← layout maths. No Vue, no DOM. Unit-tested directly.
src/viz/vue/Gantt.vue     ← renders it, emits deltas.
```

The core knows how to stack overlapping bars into lanes. It does not know what a bar *means*, what a colour encodes, or what happens on drop. That split is why the cores are testable without a browser.

**How far that goes varies by component, and it is worth being straight about it:**

| | framework-free core | in the Vue wrapper |
|---|---|---|
| **Gantt**, **NetworkGraph** | real algorithms: lane packing, span/point classification, force layout, projections | rendering, pointer handling, CSS |
| **PropertyEditor**, **Player** | field coercion and validation; the scrub handoff and speed ladder | rendering |
| **RadioGroup**, **Chip**, **Button**, **FilterRail** | types and a couple of predicates | essentially all of it |
| **SearchField**, **Toast** | none | all of it, because the logic *is* a watcher and a timer |
| **ChatPanel** | `chat.ts`: the message union, the `{{scope:path}}` reference grammar, the bare-numeral rule | rendering, the live region and the scroll rules |

So for `Gantt` and `NetworkGraph`, a wrapper for another framework genuinely would be a new file importing the same core; that claim is load-bearing, and the gallery's NetworkGraph example runs `ForceLayout` itself, outside the component, which only draws the positions it is given. For the small controls it would be a rewrite: there is just not much to rewrite.

Two things travel further than the components do. The cores are **exported separately** (listed under [Components](#components)), so the maths is usable from React, Svelte or nothing at all without pulling Vue in. And **`ui-kit.css` is framework-agnostic**: every `.aether-*` class and the whole token contract below is plain CSS.

Today, Vue is the only wrapper that exists.

The same discipline runs through the props. Components are **controlled**: the caller owns the state, the component renders it and emits what changed. `Gantt` never mutates an item. `Player` never advances the clock. `NetworkGraph` never decides where a node lives. `Toast` does not own its own message.

**Zero runtime dependencies.** Vue is a peer dependency; nothing else is a runtime dependency.

---

## Install

Not on a public registry. Depend on it by git ref, pinned to a tag:

```json
{
  "dependencies": {
    "@aether/ui-kit": "github:aethereng/aether-ui-kit#v0.43.0"
  }
}
```

Tags are immutable. A published tag is never re-pointed at a different commit; if a release turns
out to be wrong, the next patch tag supersedes it. That is the guarantee your lockfile rests on:
the commit it resolved keeps meaning what it meant.

The package ships raw `.vue` and `.ts`: your bundler compiles it, same as any source dependency.

**A bundler is required.**
There is deliberately no Node-importable entry point: no `main`, and every `exports` subpath
points at `.vue`, `.ts` or `.css`, none of which Node can load. `require('@aether/ui-kit')` will not
work and is not meant to. `scripts/check-exports.mjs` enforces the decision. It resolves and builds every subpath through a real Vite build against the packed
tarball, and it *fails* on a subpath pointing at a `.js` file, so it cannot inherit the
exemption from the `.vue` targets beside it. Such a target is one a consumer could reasonably
`require()`, with nothing having ever executed this package under Node.

With Vite, keep it out of the pre-bundler so the Vue plugin sees it:

```ts
// vite.config.ts
optimizeDeps: { exclude: ['@aether/ui-kit'] }
```

---

## The token contract

Read this part. It is the one thing that bites people.

Kit components read their colours from `--aether-*` custom properties, apart from a few shadows, highlights and a scrim in near-black or white at low alpha, which sit over any theme. The package ships a **fallback** palette on `:root` so an unstyled consumer still sees something sensible. Your app overrides those tokens to make the components wear your skin:

```ts
import '@aether/ui-kit/styles'   // 1. the kit's CSS + its fallback palette
import './tokens.css'            // 2. YOUR --aether-* values
```

**The order is load-bearing.** Both files define the same properties on `:root`, so they have equal specificity and the *last one wins*. Import them the other way round and the kit's light palette silently overrides your dark theme: components render light-on-dark and nothing errors.

A host bridging onto an existing design system maps token to token:

```css
:root {
  --aether-surface: rgb(var(--v-theme-surface));
  --aether-ink:     rgb(var(--v-theme-on-surface));
  --aether-cool:    rgb(var(--v-theme-secondary));
}
```

That is the whole theming story. There is no theme provider, no runtime, no build step. A CI test asserts every token the CSS *reads* is also *defined*, and that no component hardcodes a hex outside the fallback block.

---

These tokens exist so a host can express something the kit could not otherwise say:

| token | default | why it exists |
|---|---|---|
| `--aether-radius-surface` | `8px` | the SURFACE radius: `Card`, `Disclosure`. Split from `--aether-radius`, which is the CONTROL radius for chips, buttons and fields: a host retuning its controls should not silently reshape its panels. Both were a literal `8px` in two components before this existed, so they agreed by luck and neither could be tuned. |
| `--aether-selected` | `var(--aether-cool)` | the SELECTED state, a token of its own so a host can put a component's accent and the active state of RadioGroup and Chip on different brand colours. Defaults to the accent, so ignoring it changes nothing. |
| `--aether-selected-wash` | `var(--aether-cool-wash)` | the tinted form of the above |
| `--aether-control-font-size` | `12.5px` | control typography. Hardcoded until a host on a 14px type scale found its kit controls sitting visibly smaller beside its own lists, fixable only by overriding the class. |
| `--aether-ok` | `#3f6b3a` | the affirmative tone. Not `--aether-cool`, which is what `--aether-selected` derives from: a success marker in the selection colour makes "this passed" and "this is selected" the same pixels. |
| `--aether-badge-bare-share` | `80%` | how much of its tone a bare `Badge`'s words take, the rest being the ink. With no pill they stand on the page, where a light palette's tones can fall under 4.5:1 at full strength. A theme whose tones all clear 4.5:1 on its surface and panel sets `100%`. |
| `--aether-mark-warm`, `--aether-mark-cool` | `var(--aether-warm)`, `var(--aether-cool)` | the two ends of the gradient `Checkbox` lights in, for a host with a mark in two colours. Each end needs 3:1 on the grounds a host paints, with `--aether-warm-ink` as the dot on it, so a dark theme's bright pair does not carry over to a light one. Defaults to the accents, so ignoring them leaves ends that invert with the theme. |
| `--aether-stale-opacity` | `0.5` | content kept on screen that no longer matches what it was made from: a result shown while its model is edited. Put `class="aether-stale"` on it while it is stale; the content dims toward the ground it stands on, so one value serves a light and a dark theme. It stays readable and still takes the pointer. The default takes text under 4.5:1 contrast (WCAG 1.4.3), which marks it as not current. Keep `class="aether-stale-fade"` on it in both states and it fades over 200 ms as it goes stale and as it comes back; without it the change is at once. A theme that wants another value sets it beside its palette. |

### Two tokens that need a value per theme

`--aether-warm`, `--aether-rose` and `--aether-ok` are the filled Badge tones, and
`--aether-warm-ink` is the text painted on them. Both sides have to move together per theme.

**Set `--aether-warm-ink` explicitly for each theme. Do not wire it to a framework's automatic
"on-primary" colour.** Those are derived from the *light* accent and typically resolve to `#fff`
everywhere, which is correct on a dark accent and wrong on a luminous one. Measured on a real
consumer, a dark theme that way gave 2.91, 2.74 and 3.50 against a 4.5 floor.

**A theme that inverts any tone must invert all of them.** A tone left at its light-theme value
fails silently: the other three still look right, so nothing on screen says which one is wrong.

## Overlays: there is no portal

`Tooltip`, `Menu` and `Dialog` all need to escape whatever is clipping them: a panel with
`overflow: hidden`, a transformed ancestor, a stacking context. None of them uses a portal, a
Teleport, or an overlay container.

They use the browser's **top layer**: `popover` for Tooltip and Menu, `showModal()` for Dialog.
The top layer sits outside every ancestor's `overflow`, `clip`, `transform` and stacking context.
Measured inside this kit's own `Disclosure`, whose body clips by design: a 260px surface positioned
the old way showed **0 of 260px**; the same surface in the top layer showed **260 of 260px**.

Placement is CSS anchor positioning: `anchor-name` on the trigger, `position-anchor` and
`position-try-fallbacks` on the surface; so the browser tracks the anchor through scroll and
resize itself and flips it when there is no room. There is no measuring loop and no resize listener
to leak.

Where the platform is missing, the components degrade rather than throw: no `popover` means the
surface falls back to a class for visibility, no anchor positioning means a one-shot rect
calculation, and no `showModal` means a non-modal dialog. All three paths are covered by tests,
because that is the path a consumer's own test suite takes; jsdom has none of these APIs.

## Where a component's CSS lives

New components ship their CSS in the component's own `<style scoped>`. `src/styles/ui-kit.css` is for
the token palette and the older global-class components only.

This is a size rule. `ui-kit.css` is imported **wholesale** by every consumer: it
is one file behind a single `@aether/ui-kit/styles` entry, so it cannot be tree-shaken. A consumer
importing one component today pays for every rule in it, including components it will never render.
Scoped CSS travels with the component and disappears when the component is not imported.

Player, Disclosure and DateField follow this. Chip, Button, SearchField, Toast, ChatPanel, the joined RadioGroup and
PropertyEditor predate it and still live in the global sheet; they are not worth moving, and nothing new should join them.

The exception is genuinely shared machinery (the tokens themselves, the coarse-pointer floor, the
focus ring, the pressed look), which every component needs and no component owns.

## Components

| | Import | What it is |
|---|---|---|
| **Chip** | `controls/chip` | Toggle chips with counts and colour dots. Multi-select via a `Set`. |
| **Button** | `controls/button` | An action button in one of four tones (neutral, primary, warning, danger), a closed set chosen by `tone`. `count` draws a number before the label, for a chip that selects or opens what it counts. |
| **Disclosure** | `controls/disclosure` | A collapsible panel whose header row can hold its own controls: a link or a badge stays reachable while the panel is shut. Not a `<details>`, because everything after a `<summary>` is hidden while it is closed. |
| **FilterRail** | `controls/filter-rail` | Groups of toggle chips with clear-all and a hidden-count readout. Vertical sidebar or horizontal bar. |
| **Badge** | `controls/badge` | Static status marker in four tones. A `<span>`; if it is clickable it is a `Chip`. |
| **Callout** | `controls/callout` | A block of running text that stays in the page, in one of four tones (`info`, `success`, `warning`, `danger`), with an optional `title`. A screen reader hears the tone as a word before the text. `live` announces it, for a callout that appears in answer to something. |
| **DateField** | `controls/date-field` | A date input with the kit's own picker. Keeps the native input for typing and the OS wheel on touch; replaces only the desktop popup, which cannot be themed. |
| **FileDrop** | `controls/file-drop` | A file chooser in a zone that takes dropped files. A real `<input type="file">` stays the control: Tab reaches it, Enter and Space open the chooser, `accept` and `multiple` reach it; a label in the button look opens it by pointer. A choice and a drop emit the same `choose`, and a polite live region reads the names. `open()` opens the chooser from elsewhere. |
| **Tabs** | `controls/tabs` | A strip of tabs over one panel. Each tab is a `role="tab"` button and the strip is one tab stop; the arrows choose as they move and wrap, Home and End reach the ends, a disabled tab is skipped. The chosen tab is `aria-selected` and underlined; a tab's `count` is drawn after its label. The panel is the default slot, given the chosen tab's id; `#end` draws after the tabs, outside the tablist. `fill` shares the strip's width. |
| **SidePane** | `controls/side-pane` | A pane beside the main area that changes form with the window: a column from 1280 px, a panel from 768 px that pushes its neighbour aside while `open`, a sheet below that at `peek`, `half` or `full`. A flex item in the host's row. The sheet's handle is a focusable separator valued by each height's name in `heightNames`, moved by Up, Down, Home, End, Enter, Space, a drag or a tap. Escape closes a panel or brings a sheet to its peek. |
| **RadioGroup** | `controls/radio-group` | One choice out of a few, as separate buttons, one strip with `variant="joined"`, a dot per option with `variant="dots"`, the label being the dot's accessible name, or a card per option with `variant="tiles"`, its label a title over the option's `line`. A `role="radiogroup"`; `null` when nothing is chosen. Arrows select, and wrap unless `wrap` is false; one tab stop. |
| **StepControl** | `controls/step-control` | Steps in order, one at a time: Back, a dot per step, the count ("n of N" unless `countLabel` says otherwise), Next. Built on RadioGroup's dots and on Button; Back is disabled on the first step and Next on the last. It takes no key outside its own focus. In a narrow holder the dots wrap. |
| **FigureLine** | `controls/figure-line` | A line of words with values in it: `template` names each value in braces, `values` holds them. Each value is a `<data>` element in figures of one width; a value not there yet shows `pending`. One inline element with no colour of its own. `resultText` in `controls/core` gives a computed result's text (three figures, noise as 0, no `e`), and `copyFullValues` copies the full values. |
| **Card** | `controls/card` | A panel surface: bordered, padded, holds content. Static: a clickable card is a different component. Padding and radius match `Disclosure`. MathML inside it keeps a fraction at the text's size and scrolls when wider than the card. |
| **AnimatedFigure** | `controls/animated-figure` | A short looping picture under a one-line `caption`, to show a gesture or a flow. The picture is the default slot, an inline SVG animated by CSS and coloured from the theme's tokens. It pauses while a pointer is over it and while focus is in it (the figure is one tab stop), with a pause mark in its corner. Under reduced motion it holds the frame `stillAt` seconds into the loop. |
| **Legend** | `viz/legend` | What the colour on a drawing means for one field: a ramp from `stops` with the `ticks` the app has formatted, or the app's own sentence for a field that is zero or has no finite range. `rows` are line samples with their labels, each style drawn by the stroke `LinePlot` draws it with. |
| **ProgressOverlay** | `controls/progress-overlay` | A full-page card for work the app must wait on, shown through the deferred flag: a title, what is being worked on, a bar that sweeps or fills to `progress` with the time left beside it, a line of detail, and a stop button. `aside` takes it away at once. |
| **Scrim** | `controls/scrim` | A dimmed layer behind a floating panel, a button named by `label` that emits `close` when pressed. It traps no focus; the caller places it with `--aether-scrim-inset` and `--aether-scrim-layer`, and handles Escape. |
| **Gallery** | `controls/gallery` | Sample cards in one section per family: a picture, a title, a line, chips, a foot and a note; or a family of compact tiles. Emits `open` with the item's id, and `chip` with the id and the chip's value. The page around it stays the app's. |
| **Spinner** | `controls/spinner` | Indeterminate busy indicator. `label` names it for a screen reader; omit it when text beside it already says what is happening. |
| **Icon** | `controls/icon` | An icon from an SVG path string on a 24 by 24 grid, the form `@mdi/js` exports; the app keeps the icon set. 1em unless `size` says otherwise; `label` names it, and without one it is hidden from a screen reader. |
| **Tooltip** | `controls/tooltip` | Hover, focus and tap tooltip that escapes any ancestor clipping it, via the top layer. It stays down while any element in its slot carries `aria-expanded="true"`: a menu button, or an open tree or combobox inside a group the tooltip wraps, which keeps the tip down for the whole slot. |
| **CopyButton** | `controls/copy-button` | An icon that puts words on the clipboard and says how that went: Copied, or Not copied where the write is refused, for 1.5 s, in its tooltip and its accessible name. A 44 px tap area on a coarse pointer. |
| **Menu** | `controls/menu` | Dropdown menu with the full APG keyboard model. |
| **Dialog** | `controls/dialog` | Modal dialog over the native `<dialog>` element. |
| **SearchField** | `controls/search-field` | Search input whose clear button appears only once there is something to clear. |
| **ChatPanel** | `controls/chat-panel` | Message log + compose box. Owns the log; you own what Send *does*. Plain text with Queue, Send and Apply reply by default. `rich` reads a reply as markdown with `{{scope:path}}` reference chips, draws marks, and follows and announces a message that is still arriving; `refScopes` sets the scopes the chips read. Slots add the rest: `entry` for entries of your own kind, `message-extra`, `above-compose`, and `actions` with `shortcut` for your own buttons. |
| **ChatRefChip** | `controls/chat-ref-chip` | One reference as a chip: the value, its unit and where it came from. A reference that could not be resolved says so. |
| **Toast** | `controls/toast` | Transient status pill that fades itself out. Controlled: you own the message. |
| **Player** | `controls/player` | Playback bar: play/pause/replay, scrub, speed, precompute progress, and before the compute a card with its estimate, Start and Cancel. `stepped` walks a result in whole steps with Previous and Next. Unit-agnostic: drives simulation seconds or calendar days. |
| **Switch** | `controls/switch` | Boolean toggle as a slim switch, or a pill with `variant="pill"`. One bare input; you own the label. A switch is one setting that acts at once; to tick items in a list, or a choice that waits for an Apply, use a Checkbox. |
| **Checkbox** | `controls/checkbox` | One choice in a list, drawn as a small key: a well when off; when on it stands up and lights, with a dot; a group partly on is dimmed, with a bar. `variant: 'round' \| 'square'` draws a flat ring off and the same light with a check on. A checkbox ticks items in a list, down to 16px in a row, or a choice that waits for an Apply; one setting that acts at once is a Switch. A `role="checkbox"` button holding its label, so it takes no part in a form's submission. Whatever is interactive in the label keeps its own keys and clicks. A button may not hold interactive content, so write "I accept the terms" with a link as a `Checkbox` and a `<label for>` beside it, with the link in the label. |
| **TextField** | `controls/text-field` | Free text, single- or multi-line via `multiline`. `autogrow` tracks content instead of a fixed row count, live. |
| **NumberField** | `controls/number-field` | A typed number with its unit inside the box. Gives it on Enter or on leaving the box (or as it is typed, with `commit="typing"`); Escape puts the held number back. `values` gives a set of numbers it takes: the arrows go to the neighbouring member and a number typed to the nearest. |
| **Select** | `controls/select` | Native single-choice dropdown, themed via `appearance: base-select`. Supports `groups`. |
| **Listbox** | `controls/listbox` | One choice out of a long list that stays open: Select's `options` and `groups`, the chosen row ticked, `rows` tall before it scrolls. The arrows, Home, End and typed letters move the focus without choosing; Enter, Space or a click chooses. The filter is the caller's; `focus()` takes the focus into the list. |
| **Slider** | `controls/slider` | A dragged number with a read-out. `format` maps the stored value to what is shown, and feeds `aria-valuetext`. `ticks` marks values the scale does not make obvious; the kit draws the track and thumb so the marks land exactly. `values` gives a set it moves through, one member per step; `box` puts a NumberField where the read-out is, sharing the set; `inputId` puts an id on the range. |
| **PropertyEditor** | `property-editor` | Schema-driven form. Bind a `FieldDescriptor[]`, get an editor. Composes the standalone controls. |
| **RecordField** | `records/field` | One field of a record, in the control its `FieldView` takes (`records/core`). Gives its value when it is left or Enter is pressed. |
| **RecordTable** | `records/table` | The records of one kind as a table, a column per field (`records/core`). A cell's value goes to its row, or to every row ticked, when it is left or Enter is pressed; lines pasted go one to a row. |
| **NetworkGraph** | `viz/network-graph` | Force-directed graph over SVG. Opt-in zoom/pan/pinch, hover reporting, edge-pan while dragging. `nodeDown` reports the press on a node, so the press that starts a drag reports too. Positions are `number[]`, so the core is dimension-agnostic. |
| **Gantt** | `viz/gantt` | Lanes, spans, points and anchors in day-index space. Drag to move, edges to resize. |
| **LinePlot** | `viz/line-plot` | Lines of points against two axes that hold the data and 0 on clean ticks (`viz/core/plot`), broken where a point is not a number. Read by mouse, finger scrub and arrow keys; `read` and `pick` say which point, and the marker at `at` is the app's. `v-model:playhead` draws a playhead a person seeks along one series by click, drag, tap or keys; the plot is then a slider. Fills its holder's width; a screen reader gets the points as a table. |

All under `@aether/ui-kit/…`. Framework-free cores, importable on their own: `controls/core`, `property-editor/core`, `viz/core`, `viz/core/gantt`, `viz/core/plot`, `records/core`, `theme/core`.

`verbs` is framework-free too, and has no Vue part at all: see [Verbs](#verbs-the-edit-layer-under-an-editor) below.

There are also two plain CSS classes. `.aether-chip-row` lays pill `Chip`s, `Badge`s and `Button`s in one wrap whose
every line is a button tall. `.aether-button-group` is for a joined row of `Button`s. It is not a component because nothing in it is ever *active*: a row of commands only looks like a joined `RadioGroup`, and bending its `modelValue` contract to hold three unrelated actions would make it lie about what it is.

### PropertyEditor: where the labels sit

`labelPlacement` is `'above'` (default) or `'inside'`, set on the component rather than per field.

`'above'` is a property **sheet**: labels align down the left, values down the right, and a long
list scans well. `'inside'` puts a small permanent label in the control's own box, for **form**
surfaces: a dialog that already scrolls, where each field should read as one object. On the
gallery's example, `'inside'` makes each boxed field shorter, and the form with it.

`'inside'` moves the label on the five field types that have a box of their own. The other five
have no border to sit inside, and their labels stay exactly where `'above'` puts them:

| label moves inside | unchanged |
|---|---|
| `text` · `textarea` · `number` · `date` · `select` | `range` (a track and a read-out) · `boolean` (a slim switch) · `enum` with `variant: 'buttons'` (a button group) · `reference` and `placement` (the value, read only) |

The label is permanent, not animated: it does not rest in the value's place and rise on focus.
`placeholder` is a real `FieldDescriptor` field, and the CSS-only floating behaviour needs
`placeholder=" "`. That value would break any caller that sets a real one.

`'inside'` changes no markup. The label is moved by CSS positioning alone, so overrides written
against the field structure keep matching in both modes.

### A component, in full

```vue
<script setup lang="ts">
import Gantt from '@aether/ui-kit/viz/gantt'
import { computePPD } from '@aether/ui-kit/viz/core/gantt'

// the caller owns the data; Gantt emits day-index deltas and never touches a date
function reschedule(id: string, start: number, end: number | null) {
  const item = items.value.find((i) => i.id === id)!
  item.start = start
  if (end !== null) item.end = end
}
</script>

<template>
  <Gantt
    :items="items"
    :lanes="lanes"
    :ppd="computePPD(view, scrollWidth, ndays)"
    :ndays="ndays"
    :current-day="today"
    @drag-start="snapshotForUndo()"
    @move="reschedule"
    @drag-end="persist()"
  />
</template>
```

`dragStart` fires once before the first `move`, `dragEnd` once when the gesture ends; so a host gets exactly two hooks per gesture for an undo checkpoint and a save.

---

## Verbs: the edit layer under an editor

`verbs` is plain TypeScript with no Vue and no DOM. An app declares its vocabulary in a registry: the kinds of entity it
stores (each with the prefix its ids start with and the places it holds references to other entities), the verbs that
change them, the systems that react inside the same batch, and the reads. Every change then goes through a store.

```ts
import { createRegistry, createStore } from '@aether/ui-kit/verbs'

const registry = createRegistry({ actors: ['person', 'script'] })
registry.kind('note', { prefix: 'n' })
registry.verb<{ text: string }>({
  name: 'note.add',
  target: 'note',
  mints: true, // the store names the new note: n1, n2, …
  input: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  apply: (draft, input, context) => draft.add('note', context.id!, { Text: input.text }),
  describe: (input) => `Add a note '${input.text}'`,
})

const store = createStore(registry)
store.run([{ verb: 'note.add', input: { text: 'first' } }], { actor: 'person' }) // { ok: true, … }
store.undo('person')
```

What the store does with a batch of calls:

- It checks each call's input against the verb's JSON Schema, then against the verb's own validation, and refuses the
  whole batch with a reason and the number of the call that refused.
- It applies the batch to an overlay and commits it as one step, or commits nothing. Listeners are told the records of
  what changed, filtered by kind and component.
- It keeps a log. `undo` and `redo` walk the steps, and a saved log (`save`, `replay`) reaches the same content hash and
  the same id counters, or is refused with the reason.
- A batch can wait as a proposal: `preview` computes what it would change without touching the store, and `accept`
  commits it later, refusing it when the store moved under it unless the caller acknowledges that.
- A gesture (a drag) runs as moves that readers see at once and that commit as one step.

**Actors** name who makes a call. `createRegistry({ actors })` takes the app's names (`['person']` when none are given).
A verb may be open to some of them only, a call by an actor the registry does not hold is refused, and undo and redo
are open to the first actor only. `preview` and `accept` run as the actor the caller names; they have no default.
A saved log names the actor of each entry, so it replays only against a registry that holds every one of them: an
entry by any other actor is refused at replay, with the actor named.

**Ids** hold none of `[ ] { } ~` and no whitespace, do not start with `#`, and may hold a dot, which a path reads as
part of the id inside brackets: `box[v1.2].Size`. The name of a kind, its prefix and its group hold no dot.

`toCallSchema` gives a verb's input schema as a caller outside the app is given it: wherever the schema marks a
reference (`x-ref`), the value may also be `{ handle }`, the name an earlier call of the same proposal gave the entity
it creates. The content hash is SHA-256, computed inside the module, so the kit still has no runtime dependency.

---

## Records: the rules of a record editor

`records/core` is plain TypeScript, like `verbs`. An app declares each kind of record once, as a `KindDecl`: its fields in
display order, each a `FieldDecl` with the JSON Schema of its value (`x-ref` names the kind a reference points into),
its words, the quantity its numbers measure, its group, its control and, for a choice, its options or groups of options;
and, for a kind whose records take one of
several shapes, the `tag` that tells them apart, the `common` fields every variant takes, and each `Variant`'s own
fields, required fields, references and quantities. Numbers are shown and read through the app's `Units`.

```ts
import { formFields, tableColumns, valueFor, type KindDecl } from '@aether/ui-kit/records/core'
```

From a declaration the core gives:

- the schemas a kind's verbs check against: `fieldsSchema` for an update's set, `createSchema` for a create's record,
  `withoutCleared`, where a null given for an optional field clears it unless its schema stores null;
- the form: `formFields` (the fields a variant takes, each in its control, a choice of another record offering the ids
  the app holds), `groupFields`, `keepOnVariant` (what a draft keeps when its variant changes) and `issueField` (the field
  a verb's refusal names);
- the table: `tableColumns`, `takesField`, `quantityOf`, the column widths (`numberWidth`, `choiceWidth`, `textWidth`,
  `isCut`), and the cell rules `cellText`, `valueFor`, `cellChange` and `pasteRows`, where a change to several rows goes
  to every row or to none, and a field declared `readonly` takes none;
- beside the store: `deleteClosure` (every record a delete must take with it, from the app's delete plan), `stepWords`
  (the words of each step undo and redo walk) and `draftKeeper` (drafts a form leaves unapplied, dropped with their
  record).

A field whose control is the app's own is declared `control: 'app'`: `formFields` gives it the kind `app`, and the app's
form draws it. The verbs a change calls stay the app's.

`records/field` is `RecordField.vue`, one field of a form. It takes a `field` (a `FieldView` from `formFields`), the
`value` the record holds, the app's `units` and an `issue` to show beside it. It emits `commit` with the value when the
field is left or Enter is pressed, and only where the value
differs from the record's; `invalid` with the words for text it cannot read; `open` with the id a choice of another
record links to; and `restored` when Escape puts back a value typed and not given. With nothing typed, Escape goes on to
whatever holds the form. A refusal is announced as it appears, and its control is marked invalid and described by it.
`flush` gives what is typed and not yet given, for a form's Enter and its button for a draft. A number is
typed in the unit shown and given as the record stores it. A `placeholder` is a value shown greyed in a number, a free
text or each box of three numbers, where the box holds no text: a number as a held one shows, in the unit and the digits of
the field. It is read only, gone as soon as anything is typed, never given to the record, and every other control ignores
it. A field declared `readonly` is shown and gives nothing. A field
of `control: 'app'` draws nothing, its label and its `issue` included: the app draws its control in that place, with the
field's label and any refusal of its value beside it.

`records/table` is `RecordTable.vue`, the records of one kind as a table. It takes the `kind`, its `rows` (every record,
those the `query` hides among them), the app's `units`, `optionsOf` (the values a choice column offers: given a row, those its cell
offers), whether it is `editable`, the `openId` of the row the app has open, the `empty` words for a table with no row shown, and `run`: a
function that takes the values a change gives a field, one per row, and answers null where it took them all, or the row
and the words of its refusal. A cell's value is given when the cell is left or Enter is pressed, and Escape puts the cell
back as the record holds it. A change in a ticked row goes to every ticked row, and lines pasted into a cell go one to a
row from there down, each as one `run`; where a change cannot go to every row, nothing runs and the reason is shown
beside the cell. It emits `open` with the id of a row whose id is clicked. `ticked` is a `v-model` the app may hold. A free-text column
is edited in its cells unless the app sets `textEdited` to false, which shows it as text. A field's declared `options`, `groups` and
`blank` give a cell its words and its choices. From 100 rows on, only the rows in sight and a screenful each side are drawn,
the rest a gap of their height; a cell scrolled out of them is left first, which gives what is typed in it. The table has no name of its
own: the app names the region it sits in, a section with an `aria-label` for example. The head (which kind
is shown, the counts) and what a change calls stay the app's. The table paints its fixed head and first columns in
`--aether-record-table-ground`, the surface unless the app sets it to another colour the table sits on.

---

## Small parts: a busy flag, a popover's close, the theme

`controls/composables` holds two Vue composables, each over a framework-free core in `controls/core`.

- `useDeferredFlag(source, { showDelayMs, minVisibleMs })` gives a flag for the eye from a raw one ("a save is
  running"): it shows only once the source has been up `showDelayMs`, so quick work never flashes a spinner, and once
  shown it stays up at least `minVisibleMs`. Its core is `deferredFlag(onChange, options)`, which holds the defaults.
- `useDismiss(open, root, trigger, options)` closes a popover the way a menu closes: on Escape, which hands focus back to
  `trigger`, or on a press outside `root`, which holds both the popover and its control. By default the popover takes
  Escape before the page and marks it used, so a page handler that reads `defaultPrevented` can skip the press; an Escape
  pressed inside the popover reaches what it holds first, so a field that uses it to put back a value keeps the popover open,
  and the next Escape closes it; and an input method composing text keeps its Escape. `{ first: false }` reads Escape after
  the page's own handlers, unmarked; `{ keepComposition: false }` closes on a composing Escape too. Its core is `bindDismiss(window, target,
  options)`, which gives back the call that unbinds it.

`theme/core` puts an app's palette on the page. `createThemeController({ themes, dark, light, storageKey, prefix, paper })`
writes each theme's colours as `--<prefix>-<role>` custom properties holding comma-separated triples (`18,24,38`, read as
`rgb(var(--app-surface))` or `rgba(var(--app-surface), 0.7)`) under one selector, `[data-theme='<name>']`, and sets
`data-theme` on the document root. Called at module scope, it does this before anything mounts. The reader's choice is
kept under `storageKey`, and without one the page follows the OS. With `paper` (the default), the document wears the light
theme while it prints and the reader's theme after; `paper: false` prints in the reader's theme. The controller is read
through `name`, `isDark` and `colors`, turned by `toggle`, and heard through `subscribe`. Where storage is blocked it follows
the OS and keeps the choice for the page. `dispose` takes off its print listeners and subscribers, for a controller replaced by a
hot reload. `theme/refs` gives a Vue app the same state as refs: `themeRefs(controller)`, callable at module scope beside it.
`hexToTriple` and `cssTokens` are exported too. The palettes stay the app's, and so does the stylesheet that maps the kit's `--aether-*` tokens onto them.

---

## A legend, a busy overlay, a gallery of samples

Each takes plain data, and the app says how it looks where its look differs from the default. Each part's inner elements carry
`aether-legend__*`, `aether-progress-overlay__*` or `aether-gallery__*` classes, which an app's own rule can name under a class of its own.

- `viz/legend` is one field. `stops` is the colour list the drawing itself colours from, and `ticks` are text the app has
  formatted, so a value reads on the bar as it reads elsewhere. `state` is `ramp`, `zero` or `nonfinite`: the last two draw no bar,
  since neither has a range to show, and `note` is the sentence in its place, in the app's words. `noValueColor` and `noValueKey`
  explain a colour the ramp cannot place. A panel around it, and the words for a field still on its way, stay the app's.
- `controls/progress-overlay` shows through `useDeferredFlag`, so `open` is the raw flag. `aside` takes it away at once, for the moment what
  it covers becomes the thing to watch. `progress` is a fraction from 0 to 1, for work that can report one; without it the bar sweeps.
  `stoppable`, `stopLabel` and `stopDanger` set the button, and the `mark` slot takes one decorative figure, such as a logo or a
  `Spinner`. A theme sets `--aether-progress-overlay-scrim`, `--aether-progress-overlay-scrim-filter`, `--aether-progress-overlay-shadow`,
  `--aether-progress-overlay-comet-glow` and `--aether-progress-overlay-mark-glow-low` and `-high`; `--aether-progress-overlay-card-end` and
  `--aether-progress-overlay-stop-gap` are its two spaces, and `--aether-font-display` is the title's face.
  It is not a modal: Tab still reaches the page behind it, and there is no focus trap, scroll lock or Escape, so an app that must
  block its page makes its own content inert while this shows. It is `position: fixed` and outside the top layer, so it goes where
  no ancestor sets a transform, a filter or `contain`.
- `controls/gallery` takes `families` and `items`, and emits `open` with an item's id. An item has a `picture`, already the address
  for the theme in force, or an `icon` path in its place, with `foot` and `footIcon` at the card's foot and a `note` beside its
  button. The picture stands on `--aether-gallery-ground`. The page around it stays the app's: its head, whether it scrolls as a page
  or as a layer, what closes it, and any way in that is not a sample.

---

## Gallery

### **[aethereng.github.io/aether-ui-kit](https://aethereng.github.io/aether-ui-kit/)**

The components, live, each with its props, emits, exposed methods, and a copyable worked example including its data. Deploys when a version tag is pushed, or by hand from the Actions tab.

Or run it locally:

```bash
npm install
npm run dev
```

The gallery is also the kit's own proof. It is a **host app**: it defines the `--aether-*` tokens itself and flips them at runtime, so if theming were broken the page would show it. Its NetworkGraph example runs the layout core, `ForceLayout`, itself and gives the Vue component only the positions to draw.

---

## Testing

```bash
npm test -- vitest src/__tests__/contrast.test.ts   # named test files, stopped at 10 minutes
npm run test:full    # every test, no time limit: before a release tag
npm run type-check   # vue-tsc
npm run types:check  # regenerates the committed .d.ts files and fails if they differ
npm run check:exports  # packs the package and builds every exports subpath from the tarball
npm run lint:check   # eslint, reports only
npm run lint         # eslint --fix: rewrites the files it can fix
npm run build        # type-check + build the gallery
```

**Use the Node in `.nvmrc` (24+).** The dev toolchain needs it: jsdom 30 wants
`^22.22.2 || ^24.15.0 || >=26.0.0` and undici 8 wants `>=22.19.0`. On an older Node,
`npm ci` merely *warns* and the suite then dies inside undici with
`webidl.util.markAsUncloneable is not a function`, which names neither Node nor jsdom and
reads convincingly like a broken test. This is a *development* requirement only: the package
itself has zero runtime dependencies, so there is deliberately no `engines` field gating
consumers on a Node they do not need.

The tests are in three layers that exist for different reasons:

- **Cores**: lane packing, span-vs-point classification, force-layout convergence, the scrub handoff, speed cycling, field coercion, and the verb store's batches, undo, proposals and replay. No DOM. This is where the logic lives, so this is where most tests live.
- **The package contract**: that every `exports` subpath resolves to a file that exists; that runtime dependencies stay at zero; that the token contract holds. Whether each subpath reaches the published package is `npm run check:exports`, which packs the package and builds every subpath from the tarball: too slow for a unit test. Both classes of bug here have shipped once: an entry point that 404s for anyone installing normally, and CSS reading tokens no palette defined.
- **Wrapper / pointer layer**: real `pointerdown`/`move`/`up` sequences against rendered DOM. This layer exists because that is where these components have actually broken: an extraction renamed a class, every hit-test selector silently stopped matching, and drag, resize and create were all dead while everything still compiled and type-checked.

### What earns a place here

A component is extracted when it has **two real consumers**. `Checkbox` is the one exception: it was designed here. Before extracting, we check the candidates share a render paradigm, a data shape, *and* an interaction contract. Where two consumers genuinely differ along one axis, that axis becomes a prop (`FilterRail`'s `orientation`, `Player`'s `speedMode`, `RadioGroup`'s `variant`) or a slot (`ChatPanel`'s `actions`), not a second component and not an open style hook.

---

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
