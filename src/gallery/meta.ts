/* Gallery metadata: the single source for section titles, import lines, API tables, and the
 * worked example shown under each demo.
 *
 * Every prop and emit below is transcribed from the component's own defineProps/defineEmits.
 * If a signature changes and this file does not, the gallery is lying; so treat this as part
 * of the component contract.
 *
 * This file holds NO example code. Each section's Template and Script tabs are sliced at runtime
 * out of the example file that renders its demo (src/gallery/examples/), so what is on screen is
 * always the code that ran. There used to be `template` and `script` strings here as a second
 * copy, and they had drifted in 8 of 10 sections before being deleted -- a hand-maintained twin
 * of a live demo is a stale twin. Do not reintroduce them.
 *
 * `core` names the framework-free module a component sits on, when it has one. That split is
 * the kit's whole architecture: mechanics in a plain-TS core, a thin wrapper per framework.
 *
 * The parts added after this file neared 1,000 lines have their pages in metaParts.ts beside it.
 */
import { PART_PAGES } from './metaParts'

export type Group = 'Controls' | 'Overlays' | 'Forms' | 'Visualization'

export interface ApiRow {
  name: string
  type: string
  note?: string
}

export interface CompMeta {
  id: string
  name: string
  /* ONE component per section, so this is always a real import specifier. There used to be an
     `imports` list here for sections documenting several at once; because those emitted
     `import A · B from 'x · y'`, which is not code, into a block with a copy button. The list
     fixed the symptom; one section per component removes the cause, and a reader looking for
     Select now finds a section called Select. */
  subpath: string
  group: Group
  /** One line: what it is. Shown under the heading. */
  blurb: string
  /** Optional second paragraph for the pieces that need the reasoning stated. */
  detail?: string
  /** Framework-free core module, when the component has one. */
  core?: string
  props: ApiRow[]
  /** Optional: a purely presentational component (Badge) reports nothing back. */
  emits?: ApiRow[]
  /* Slots were the gap: four components take one and the API tables documented none of them, so a
     reader could see every prop a component accepts and still not know it could hold an icon. */
  slots?: ApiRow[]
  /** Methods and refs reachable through a template ref, for the components that expose any. */
  exposed?: ApiRow[]
}

export const COMPONENTS: CompMeta[] = [
  {
    id: 'date-field',
    name: 'DateField',
    subpath: '@aether/ui-kit/controls/date-field',
    group: 'Forms',
    blurb: 'A date input with its own calendar popup.',
    detail:
      'A date input with its own calendar popup. The native input stays for typing, and on touch for the OS picker; the popup replaces only the desktop one, which browsers do not let you style. Value is `YYYY-MM-DD`, or empty.',
    props: [
      { name: 'modelValue', type: 'string', note: "`YYYY-MM-DD`, or '' for empty; v-model" },
      { name: 'id', type: 'string?', note: 'reaches the inner input, so `<label for>` works' },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: string]' }],
  },
  {
    id: 'radio-group',
    name: 'RadioGroup',
    subpath: '@aether/ui-kit/controls/radio-group',
    group: 'Forms',
    core: '@aether/ui-kit/controls/core',
    blurb: 'One choice out of a few, as separate buttons, a joined strip, a row of dots or tiles.',
    detail:
      'One choice out of a few, drawn as buttons. A `radiogroup`: one tab stop, arrows that move and select, disabled options skipped. `modelValue` may be null for "nothing matches", which a preset picker over continuous state needs. `variant: \'joined\'` draws the options as one strip; `variant: \'dots\'` draws a dot per option, its label the dot\'s accessible name; `variant: \'tiles\'` draws a card per option, its label a title over its `line`, with a mark in the corner filled on the chosen one; with an option\'s `icon` or the `drawing` slot each card is a figure, a drawing over a short label, the chosen one edged and washed in the selection colour; `variant: \'bars\'` draws the dots as bars sharing the row, and an option\'s `seen` marks its dot or bar as visited. `wrap: false` stops the arrows at the ends.',
    props: [
      { name: 'options', type: 'RadioOption<V>[]', note: '{ value, label, disabled?, hint?, line?, icon?, tone?, seen? }; hint opens in the kit Tooltip on a resting pointer or keyboard focus; line is the tiles look\'s second line; icon is a path drawn above a tile\'s label; tone (info, success, warning, danger) draws the option in that tone when it is chosen; seen marks a dot or bar as a step visited' },
      { name: 'modelValue', type: 'V | null', note: 'controlled; v-model; null = nothing chosen' },
      { name: 'ariaLabel', type: 'string?', note: 'the group\'s accessible name' },
      { name: 'variant', type: "'separate' | 'joined' | 'dots' | 'tiles' | 'bars'?", note: 'separate buttons (default), one strip at the button height, a dot per option, a card per option, or a bar per option sharing the row' },
      { name: 'wrap', type: 'boolean?', note: 'default true: an arrow past the last goes to the first' },
      { name: 'columns', type: 'number?', note: 'the separate and tiles looks: the options in a grid of this many equal columns, in their order; tiles take a column each without it' },
      { name: 'hintPlacement', type: "'top' | 'bottom' | 'left' | 'right'?", note: "where an option's hint opens; default 'top'" },
      { name: 'size', type: "'tool'?", note: 'the joined look: the strip at the tool size, level with an aether-button-group--tool beside it; default the button height' },
      { name: 'float', type: 'boolean?', note: 'the joined look: the strip floats over a drawing with the deeper --aether-shadow-float, as an aether-button-group--float beside it; default false, the strip keeps --aether-shadow' },
    ],
    emits: [
      { name: 'update:modelValue', type: '[value: V]', note: 'v-model, and the only event it emits' },
    ],
    slots: [{ name: 'drawing', type: '{ option: RadioOption<V>; checked: boolean }', note: "the tiles look: a tile's drawing above its label, for an option with no `icon`; the caller's own small SVG" }],
  },
  {
    id: 'figure-line',
    name: 'FigureLine',
    subpath: '@aether/ui-kit/controls/figure-line',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A line of words with values in it, each value named in braces where it goes.',
    detail:
      'A line of words with values in it: `template` names each value in braces, `values` holds them by name. Each value is a `<data>` element with its number in `value`, in figures of one width. A name with no value yet shows `pending`; a value the template does not name draws nothing. One inline element, so a screen reader reads it as one sentence. No colour of its own. A computed result takes its text from `resultText` in the core: three figures, noise as 0, no `e`, and a power of ten in superscripts, which a value draws at 1.35 times its size so they read at about three quarters of a digit’s height; with `{ column: true }` each value of a table column prints to the last place of the column’s largest, so the column reads with one number of decimals; `copyFullValues` on a copy event gives the full number of each value.',
    props: [
      { name: 'template', type: 'string', note: 'the words, a value named in braces where it goes: "Peak {t} °C"' },
      { name: 'values', type: 'Record<string, FigureValue>', note: 'a number, or { value, text } with the text drawn for it' },
      { name: 'format', type: '(value: number) => string?', note: 'the text of a plain number; default String(value)' },
      { name: 'pending', type: 'string?', note: 'what a value not there yet shows; default an ellipsis' },
    ],
  },
  {
    id: 'chip',
    name: 'Chip',
    subpath: '@aether/ui-kit/controls/chip',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'Toggle chips with an optional count and colour dot. Multi-select via a Set.',
    detail:
      'Toggle buttons, for filtering. `modelValue` takes one value or a `Set` for multi-select. An option can carry a count, a colour dot or a swatch, and `muted` dims one without disabling it, so an empty facet stays visible and still clickable. An option\'s `tone` draws it on in that tone. A disabled chip with a `hint` stays a tab stop, `aria-disabled`, so the hint saying why opens on keyboard focus. With `command` the chips are commands: no pressed state, and a press reports the chip. Pill Chips, Badges and Buttons inside an element of class `aether-chip-row` share one wrap whose every line is a button tall, each item mid-line, so the row stands level with a Button and a box of n lines is n lines and their gaps tall.',
    props: [
      {
        name: 'options',
        type: 'ChipOption<V>[]',
        note: "{ value, label, count?, dotColor?, swatch?, color?, muted?, disabled?, tone?, title?, hint?, controls?, expanded? }; hint opens in the kit Tooltip on a resting pointer or keyboard focus, and a disabled chip with a hint keeps its tab stop for it; tone ('info' | 'success' | 'warning' | 'danger') draws the chip on in that tone; controls is the id of what the chip opens, and the chip then carries aria-controls and aria-expanded in place of aria-pressed, open while it is on unless expanded says otherwise",
      },
      { name: 'modelValue', type: 'V | Set<V>?', note: 'single value or a Set for multi-select; command chips need none' },
      { name: 'command', type: 'boolean?', note: 'the chips are commands: no aria-pressed and no on look; a press emits toggle' },
      { name: 'variant', type: "'pill' | 'row'?", note: 'inline filter chip vs sidebar list row' },
      { name: 'hintPlacement', type: "'top' | 'bottom' | 'left' | 'right'?", note: "where a chip's hint opens; default 'top'" },
      { name: 'countFirst', type: 'boolean?', note: "each chip's count before its label, grouped: a count chip; each chip carries data-value" },
      { name: 'ariaLabel', type: 'string?' },
    ],
    emits: [{ name: 'toggle', type: '[value: V]', note: 'caller owns the Set; chip only reports' }],
  },
  {
    id: 'switch',
    name: 'Switch',
    subpath: '@aether/ui-kit/controls/switch',
    group: 'Forms',
    blurb: 'Boolean toggle as a slim switch, or a pill. One bare input; you own the label.',
    detail:
      'A boolean, drawn as a slim switch, or as a pill with `variant="pill"`. One bare `input[type=checkbox]` with no wrapper and no label of its own: pair it with a `<label for>` so the label can carry whatever the surface needs: a count, a swatch, a second line. A switch is one setting that acts at once; to tick items in a list, or a choice that waits for an Apply, use a Checkbox.',
    props: [
      { name: 'modelValue', type: 'boolean', note: 'controlled; v-model' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'readonly', type: 'boolean?', note: 'takes no toggle; drawn on the surface inside the read-only edge, undimmed; still focusable' },
      { name: 'variant', type: "'pill' | 'slim'?", note: "default 'slim': a thin track and knob in a 38 by 24 px room and target; 'pill' draws the full 38 by 22 px track" },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: boolean]' }],
  },
  {
    id: 'checkbox',
    name: 'Checkbox',
    subpath: '@aether/ui-kit/controls/checkbox',
    group: 'Forms',
    core: '@aether/ui-kit/controls/core',
    blurb: 'One choice in a list, drawn as a small key: off, on, or partly on for a group.',
    detail:
      'A well when off; when on it stands up and lights, with a dot; a group partly on is dimmed, with a bar. `variant` draws a round or a square box instead: a flat ring off, and on the same light with a check. A checkbox ticks items in a list, down to 16px in a row, or a choice that waits for an Apply; one setting that acts at once is a Switch. Controlled, and a press on a group partly on asks for all of it on. The two ends of its light are `--aether-mark-warm` and `--aether-mark-cool`.',
    props: [
      { name: 'modelValue', type: 'boolean', note: 'controlled; v-model' },
      { name: 'mixed', type: 'boolean?', note: 'a group partly on; wins over modelValue' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'label', type: 'string?', note: 'accessible name of a key with no words in its slot' },
      {
        name: 'variant',
        type: "'key' | 'round' | 'square'?",
        note: "default 'key'; 'round' and 'square' draw a flat ring off and the same light with a check on",
      },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: boolean]', note: 'what a press asks for' }],
    slots: [{ name: 'default', type: 'words', note: 'the visible label, inside the button, and its accessible name' }],
  },
  {
    id: 'text-field',
    name: 'TextField',
    subpath: '@aether/ui-kit/controls/text-field',
    group: 'Forms',
    blurb: 'Free text, single- or multi-line.',
    detail:
      'Free text. `multiline` renders a textarea instead, resizable vertically only so it cannot escape its column. `autogrow` tracks content instead, live, in place of a fixed `rows`. Commits on every keystroke. `suffix` draws a unit or an extension inside the box after the text, as NumberField does, and the `#icon` slot an icon before it, one line only: the box is then a wrapper, `id`, `aria-*`, the form-control attributes and listeners reach the input, and a class, a style and data-* stay on the box. A caller’s `aria-invalid` draws the edge in the danger tone, focused too; the error text goes in a danger Callout the field’s `aria-describedby` points at.',
    props: [
      { name: 'modelValue', type: 'string', note: 'controlled; v-model' },
      { name: 'multiline', type: 'boolean?', note: 'render a textarea instead' },
      { name: 'rows', type: 'number?', note: 'visible rows when multiline; ignored once autogrow is on' },
      { name: 'placeholder', type: 'string?' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'readonly', type: 'boolean?', note: 'full ink, the read-only edge, no caret; still focusable to select and copy' },
      { name: 'autogrow', type: 'boolean?', note: 'multiline only; height tracks content, live, up to 8 rows, then scrolls internally' },
      { name: 'suffix', type: 'string?', note: 'one line only; words inside the box after the text, never read by the kit' },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: string]' }],
    slots: [{ name: 'icon', type: 'no props', note: 'one line only, a multiline field takes none; a leading icon inside the box before the text, the caller’s own markup, in the soft ink and aria-hidden; a press on it focuses the input' }],
  },
  {
    id: 'number-field',
    name: 'NumberField',
    subpath: '@aether/ui-kit/controls/number-field',
    group: 'Forms',
    core: '@aether/ui-kit/property-editor/core',
    blurb: 'A number, with its unit inside the box. Not a `type` on TextField.',
    detail:
      'A number, with its unit inside the box. It gives the number on Enter or on leaving the box, once, and Escape puts the held number back. With `commit="typing"` it gives each complete number as it is typed, so typing "1." leaves the model alone on the way to 1.5. Clearing emits `undefined`, which is distinct from 0. `precision` derives `step` when `step` is omitted. `values` gives the numbers it takes, in place of `min`, `max` and `step`: the arrows and the arrow keys go to the neighbouring member and a number typed takes the nearest member when it is given. `id`, `aria-*`, `inputmode`, `enterkeyhint`, `name`, `autocomplete`, `readonly`, `required`, `form` and `list` reach the input; the rest stay on the box.',
    props: [
      { name: 'modelValue', type: 'number | undefined', note: 'undefined = empty, not zero' },
      { name: 'min / max / step', type: 'number?', note: 'straight to the native input' },
      { name: 'precision', type: 'number?', note: 'decimal places; derives step when step is absent' },
      { name: 'suffix', type: 'string?', note: 'a unit the kit renders and never interprets' },
      { name: 'placeholder', type: 'string?' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'readonly', type: 'boolean?', note: 'no typing, wheel or step; the arrows drawn disabled; still focusable' },
      { name: 'commit', type: "'leave' | 'typing'?", note: "default 'leave': on Enter or leaving the box" },
      { name: 'values', type: 'readonly number[]?', note: 'the numbers it takes: arrows go to the neighbour, a typed number to the nearest' },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: number | undefined]' }],
  },
  {
    id: 'select',
    name: 'Select',
    subpath: '@aether/ui-kit/controls/select',
    group: 'Forms',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A single-choice dropdown over a native <select>.',
    detail:
      'A single-choice dropdown over a native `<select>` (themed where the browser allows it, and the OS picker on mobile). `options` is a flat list, `groups` renders `<optgroup>`s, and a row can carry a `subtitle` as a quieter second line.',
    props: [
      { name: 'modelValue', type: 'string', note: 'controlled; v-model' },
      { name: 'options', type: 'SelectOption[]?', note: '{ value, label, subtitle?, disabled? }' },
      { name: 'groups', type: 'SelectGroup[]?', note: 'rendered as <optgroup>; combine with options' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'readonly', type: 'boolean?', note: 'opens no list and no key moves the value; the read-only edge, no chevron; still focusable' },
      { name: 'size', type: "'compact'?", note: "a button's height, text and corner, for a row of buttons; its list opens at that size; a field's touch size under a coarse pointer" },
      {
        name: 'variant',
        type: "'filled'?",
        note: 'drawn as a filled Button is, for a choice in a bar of filled buttons: --aether-button-fill, the soft line, --aether-button-filled-shadow, the chosen words at the medium weight; read only keeps its edge, and the list is drawn as before',
      },
    ],
    emits: [
      { name: 'update:modelValue', type: '[value: string]', note: 'a pick that moves the value' },
      {
        name: 'repick',
        type: '[value: string]',
        note: 'the shown row picked again, by a click or by Enter or Space in the open list; update:modelValue stays silent. Read where the browser draws the list with appearance: base-select; a list the platform draws gives the page no event for its rows',
      },
    ],
  },
  {
    id: 'listbox',
    name: 'Listbox',
    subpath: '@aether/ui-kit/controls/listbox',
    group: 'Forms',
    core: '@aether/ui-kit/controls/core',
    blurb: 'One choice out of a long list that stays open, in groups under their headings.',
    detail:
      "A list of rows that scrolls past `rows`, for a catalogue too long for a row of buttons and a choice that has to stay in view under a filter. The rows are Select's `options` and `groups`; a group's heading stays at the top while its rows scroll. The arrows, Home, End and typed letters move the focus without choosing; Enter, Space or a click chooses, and the chosen row is ticked. A choice emits every time, the chosen row included, so a picker that closes on a choice closes. The filter is the caller's: a SearchField above the list narrows what it passes, and `focus()` takes the focus into the list.",
    props: [
      { name: 'modelValue', type: 'string | null', note: 'controlled; v-model; null when nothing is chosen' },
      { name: 'options', type: 'SelectOption[]?', note: '{ value, label, subtitle?, disabled? }, rows with no heading, before the groups' },
      { name: 'groups', type: 'SelectGroup[]?', note: 'rows under a heading each' },
      { name: 'ariaLabel', type: 'string?', note: 'the list\'s accessible name' },
      { name: 'disabled', type: 'boolean?', note: 'out of the tab order; nothing is chosen' },
      { name: 'rows', type: 'number?', note: 'how many rows show before it scrolls; default 8' },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: string]', note: 'every choice, the chosen row included' }],
    exposed: [{ name: 'focus()', type: '() => void', note: 'focuses the row that takes Tab; for a filter whose Down arrow goes into the list' }],
  },
  {
    id: 'slider',
    name: 'Slider',
    subpath: '@aether/ui-kit/controls/slider',
    group: 'Forms',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A number you drag, with a read-out beside it.',
    detail:
      'A number you drag, with a read-out beside it. `format` maps the stored value to what is shown and to `aria-valuetext`, so a 0–100 position can display as the quantity it means. `ticks` marks values on the track. It never writes a step-corrected value back. `values` gives a set it moves through, unevenly spaced if need be, one member per step of the thumb. `box` puts a NumberField where the read-out is, sharing the set, named by the labels that name the range.',
    props: [
      { name: 'modelValue', type: 'number', note: 'controlled; v-model' },
      { name: 'min / max / step', type: 'number?', note: 'straight to the native input' },
      { name: 'format', type: '(v: number) => string?', note: 'the read-out, and aria-valuetext' },
      { name: 'ticks', type: 'SliderTick[]?', note: 'marks on the track; { value, label? }' },
      { name: 'suffix', type: 'string?', note: 'a unit the kit renders and never interprets' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'values', type: 'readonly number[]?', note: 'the values it moves through; the range runs over their indices' },
      { name: 'box', type: 'boolean?', note: 'a NumberField where the read-out is, sharing the values' },
      { name: 'inputId', type: 'string?', note: 'the range input\'s id, for a `<label for>`' },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: number]' }],
  },
  {
    id: 'card',
    name: 'Card',
    subpath: '@aether/ui-kit/controls/card',
    group: 'Controls',
    blurb: 'A panel surface: bordered, padded, holds content and does nothing.',
    detail:
      'A bordered, padded surface that holds content and does nothing else. Static by design: no click, no state. Override padding at the call site for a denser or roomier box. A `math` element inside it (MathML, no library) keeps a fraction at the text\'s size and scrolls when wider than the card.',
    props: [
      { name: 'accent', type: "'info' | 'success' | 'warning' | 'danger'?", note: 'a 3px rule of the tone down the start edge: a notice' },
      { name: 'dashed', type: 'boolean?', note: 'the edge dashed in the strong line: a place something is dropped' },
    ],
    emits: [],
    slots: [{ name: 'default', type: 'no props', note: 'what the card holds' }],
  },
  {
    id: 'spinner',
    name: 'Spinner',
    subpath: '@aether/ui-kit/controls/spinner',
    group: 'Controls',
    blurb: 'An indeterminate busy indicator. Something is happening, for an unknown while.',
    detail:
      'An indeterminate busy indicator. `size` sets the diameter and the stroke follows it. `label` names it for a screen reader; omit it when text beside it already says what is happening. Motion slows under `prefers-reduced-motion` rather than stopping.',
    props: [
      { name: 'size', type: 'number?', note: 'outer diameter in px; default 16' },
      { name: 'label', type: 'string?', note: 'accessible name; omit when text beside it speaks' },
    ],
    emits: [],
  },
  {
    id: 'badge',
    name: 'Badge',
    subpath: '@aether/ui-kit/controls/badge',
    group: 'Controls',
    blurb: 'Static status marker in four tones: text that takes no press and no focus.',
    detail:
      'A static status marker in four tones. A `<span>`, not a control: if it should be clickable, that is a Chip. The kit maps a tone to pixels; deciding which tone a domain state deserves stays with the caller.',
    props: [
      {
        name: 'tone',
        type: "'neutral' | 'success' | 'warning' | 'danger'?",
        note: "default 'neutral'; host maps domain → tone",
      },
      { name: 'live', type: 'boolean?', note: 'a leading dot that pulses, for a state running now; it stands still with reduced motion' },
      { name: 'bare', type: 'boolean?', note: 'no pill: the words in the tone, drawn toward the ink, beside the dot; live on neutral is the info tone' },
      { name: 'dot', type: 'boolean?', note: "a still leading dot, the live dot's size and colour: a state that holds" },
      { name: 'dotTone', type: "'info' | 'success' | 'warning' | 'danger'?", note: "the dot's own tone, live or still: a warning dot on a neutral badge; the words keep the badge's tone. Unset, a neutral badge's dot is the info tone" },
      { name: 'wrap', type: 'boolean?', note: 'the words break onto more lines in a narrow box' },
      { name: 'edged', type: 'boolean?', note: "the tone as an edge round words in the ink, on the tone's wash: a refusal beside the box it refuses. `bare` takes its place" },
    ],
    slots: [{ name: 'default', type: 'string', note: 'the badge text; caller-supplied' }],
  },
  {
    id: 'callout',
    name: 'Callout',
    subpath: '@aether/ui-kit/controls/callout',
    group: 'Controls',
    blurb: 'Persistent, printable block of text in four semantic tones.',
    detail:
      "A block that says \"this one is different, and here is how\". It sits in the document flow, stays, and prints: the opposite of Toast on every axis. Every callout carries its severity as visually-hidden TEXT, so a failure and a note differ in the accessibility tree and in a greyscale print, not only in hue: that is the part a Card cannot substitute for. `role=\"note\"` at rest, because a report renders several on first paint and announcing each assertively would make it unreadable; `live` promotes it for a callout that appears in response to something.",
    props: [
      {
        name: 'tone',
        type: "'info' | 'success' | 'warning' | 'danger'?",
        note: "default 'info'; matches Badge's vocabulary: one name per tone across the kit",
      },
      {
        name: 'title',
        type: 'string?',
        note: 'optional heading; without one the body reads as plain text',
      },
      {
        name: 'live',
        type: 'boolean?',
        note: "default false; true → role alert (danger/warning) or status (info/success)",
      },
    ],
    slots: [{ name: 'default', type: 'no props', note: 'the body; plain text or block content' }],
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    subpath: '@aether/ui-kit/controls/tooltip',
    group: 'Overlays',
    blurb: 'Hover, focus and tap tooltip that escapes any ancestor clipping it.',
    detail:
      'Explanatory text on hover after 400 ms, on keyboard focus at once, and on a tap. It uses the platform\'s top layer, so no ancestor\'s `overflow` or transform can clip it and there is nothing to portal. `placement` picks a side, and it flips when there is no room. A tap on a touch screen opens it and a second tap closes it; a tap elsewhere or Escape closes it too. A tap on a trigger that is itself a control (a button, a link, a field) only runs the control and opens nothing; a control that has something to say afterwards calls `show()`. A finger held on any trigger, a control included, opens it, and the click that ends the hold does not press the control. While the trigger\'s `aria-expanded` is true it stands down, so a Menu or a disclosure can share the button. With `label` the slot is a plain label: drawn with an info mark after it and made a tab stop, so a hint on a label needs no native `title`. With `term` the slot is words in a sentence: the tooltip draws them inline, wrapping with the line, with a dotted underline in the soft ink, and makes them a tab stop that the tip describes.',
    props: [
      { name: 'text', type: 'string', note: 'plain text; rich content is awkward to reach by touch' },
      { name: 'placement', type: "'top' | 'bottom' | 'left' | 'right'?", note: "default 'bottom'" },
      { name: 'term', type: 'boolean?', note: 'default false; the slot is a term in running text: drawn inline with a dotted underline, a tab stop with no role, described by the tip; attributes go to the term' },
      { name: 'label', type: 'boolean?', note: 'default false; the slot is a plain label: drawn with an info mark after it, a tab stop with no role, described by the tip; attributes go to the label; `term` wins where both are set' },
    ],
    slots: [{ name: 'default', type: 'no props', note: 'the trigger element, or with `term` or `label` the words it draws' }],
    exposed: [
      { name: 'show()', type: '() => void', note: 'opens the tooltip; for a control that speaks after its own action' },
      { name: 'hide()', type: '() => void', note: 'closes it' },
    ],
  },
  {
    id: 'copy-button',
    name: 'CopyButton',
    subpath: '@aether/ui-kit/controls/copy-button',
    group: 'Controls',
    blurb: 'An icon that copies words and says how it went.',
    detail:
      'Icon only, so it can end a line of text without taking a column. The label stands in a Tooltip and names the button to a screen reader. After a press the label reads Copied for 1.5 s, or Not copied where the clipboard write is refused or the page has no clipboard, and the icon turns to a check or a cross. After a press by a pointer the tooltip opens to say it. On a coarse pointer the tap area is a 44 px square about the icon, which takes no room in the line.',
    props: [
      { name: 'words', type: 'string', note: 'what a press puts on the clipboard' },
      { name: 'label', type: 'string', note: 'what the control copies, said at rest' },
      { name: 'labelShown', type: 'boolean?', note: 'draws the label beside the icon, the outcome in its place; no tooltip' },
    ],
  },
  {
    id: 'menu',
    name: 'Menu',
    subpath: '@aether/ui-kit/controls/menu',
    group: 'Overlays',
    core: '@aether/ui-kit/controls/core',
    blurb: 'Dropdown menu with the full APG keyboard model.',
    detail:
      'A popup list of actions. Arrows move, typing jumps, Escape closes and returns focus. Items are data (separators and disabled entries included) and the caller handles what a pick does. The trigger draws at the kit\'s button height, so it lines up with Buttons in a toolbar, and on a touch screen its tap area is 44 px tall, as a Button\'s is.',
    props: [
      {
        name: 'items',
        type: 'MenuItem[]',
        note: '{ id, label, disabled?, separator?, text?, checked?, href?, target?, rel?, line?, hint?, copy?, data? }. `hint` says why a disabled item cannot be picked, under its label, and keeps it reachable by the arrows; `copy` puts its words on the clipboard and the item says Copied or Not copied before the menu closes. `checked` makes the item a toggle: a menuitemcheckbox with aria-checked, drawn with a check in the selected ink while on; a pick reports `select` and the caller flips the state. `text` (\'note\' | \'heading\') makes the row words rather than an action: no tab stop, passed by the arrows and typeahead, read where it stands; a note draws in the soft ink at the second line size, a heading as a caption in capitals. `href` makes the item an `<a role="menuitem">` that Enter follows (Space is held, so the page does not scroll); a disabled one has no href and is aria-disabled. `line` draws a quieter second line, read as the item\'s description',
      },
      { name: 'label', type: 'string?', note: 'trigger text; #trigger replaces the button' },
      { name: 'placement', type: "'bottom' | 'top'?" },
      { name: 'align', type: "'start' | 'end'?", note: "which trigger edge the surface aligns to" },
    ],
    emits: [{ name: 'select', type: '[id: string]', note: 'never fires for a disabled item; fires for a link as it is followed' }],
    slots: [
      { name: 'trigger', type: '{ open, toggle, id }', note: 'replaces the default button; `id` is the surface\'s, for the button\'s aria-controls. A Tooltip goes inside it, around the button: each adds its own anchor name, and the tip stands down while the button\'s aria-expanded is true' },
      { name: 'item', type: '{ item: MenuItem }', note: 'per-row content, e.g. an icon' },
    ],
  },
  {
    id: 'dialog',
    name: 'Dialog',
    subpath: '@aether/ui-kit/controls/dialog',
    group: 'Overlays',
    blurb: 'Modal dialog over the native <dialog> element.',
    detail:
      'A modal over the page. Focus is trapped while it is open, Escape and a backdrop click close it, and focus returns to whatever opened it. On a window narrower than `sheetBelow` (768 px, where SidePane becomes a sheet) it is a sheet on the window\'s foot at any placement: the full width, its top corners rounded, its footer last with its buttons sharing the row, and it changes form while open when the window crosses that width. The sheet draws SidePane\'s grab handle above its head: a drag down on the bar or the head pulls it, and let go past half its height it asks to close; short of that it springs back, and a sheet that is not dismissible does not move. Escape and the close button close it from the keyboard.',
    props: [
      { name: 'open', type: 'boolean', note: 'controlled; v-model:open' },
      { name: 'title', type: 'string?', note: 'accessible name, and the default heading' },
      { name: 'maxWidth', type: 'string?', note: "default '720px'; a sheet takes the window's width" },
      { name: 'dismissible', type: 'boolean?', note: 'Escape + backdrop + close button; default true' },
      { name: 'placement', type: "'center' | 'top-end'?", note: "default 'center'; 'top-end' stands in the top end corner under --aether-dialog-corner-top, modal as ever" },
      { name: 'sheetBelow', type: 'number?', note: 'the window width in px below which it is a sheet; default 768 (PANEL_FROM), 0 for never' },
    ],
    emits: [{ name: 'update:open', type: '[value: boolean]' }],
    slots: [
      { name: 'default', type: 'no props', note: 'dialog body' },
      { name: 'title', type: 'no props', note: 'replaces the heading' },
      { name: 'footer', type: 'no props', note: 'action row; omitted entirely when not supplied' },
    ],
  },
  {
    id: 'button',
    name: 'Button',
    subpath: '@aether/ui-kit/controls/button',
    group: 'Controls',
    blurb: 'An action button in four tones (neutral, primary, warning, danger), with an optional count.',
    detail:
      'A compact toolbar button. `tone` picks its colour: `primary` marks the main action, `warning` an action on things that need a look, `danger` a destructive one. `count` draws a number before the label, so a row of chips that each select or open what they count is a row of Buttons. Buttons inside an element of class `aether-button-group` draw as one joined strip, as a joined RadioGroup does, with an icon alone at the tool group size: a row of tools such as Fit and Layers. With the class `aether-button-group--tool` too, the strip stands at the tool size, for the tools over a drawing, level with a joined RadioGroup of size `tool`. With the class `aether-button-group--float` the strip lifts off the drawing with the deeper `--aether-shadow-float`, as a joined RadioGroup with `float` does. On a coarse pointer the tap area is 44px and the drawn button keeps the height it has on a mouse.',
    props: [
      { name: 'label', type: 'string', note: 'also the accessible name when the label is hidden' },
      { name: 'tone', type: "'primary' | 'warning' | 'danger'?", note: 'none is neutral; primary is filled, warning and danger are an edge and ink in their colour' },
      { name: 'count', type: 'number?', note: 'drawn before the label in strong figures, a zero included; the accessible name reads it first' },
      { name: 'disabled', type: 'boolean?' },
      { name: 'title', type: 'string?', note: 'native tooltip' },
      { name: 'labelHidden', type: 'boolean?', note: 'icon only; ignored without an #icon slot' },
      { name: 'type', type: "'button' | 'submit'?", note: "default 'button'; 'submit' presses on Enter in its form" },
      { name: 'on', type: 'boolean?', note: 'a look, for an opener while what it opens is open; the caller sets aria-expanded' },
      { name: 'block', type: 'boolean?', note: 'a bar the full width it is given; with the default slot, a summary bar or a list row' },
      { name: 'size', type: "'small'?", note: 'the smaller button height, for actions in a dense pane; the touch tap area stays 44px' },
      { name: 'href', type: 'string?', note: 'renders a link in the same look; target and rel reach it; disabled drops the href; with quiet and block, a list of links whose current one is `on` with aria-current="page"' },
      {
        name: 'variant',
        type: "'quiet' | 'link' | 'filled'?",
        note: "quiet: no border, background or shadow; a wash on hover and when on; with block, a frameless list row. link: a link's look, a button to a screen reader unless it has an href. filled: the neutral button on a raised ground (--aether-button-fill), its edge the soft line, its words at the medium weight; a tone keeps its own look",
      },
      { name: 'summary', type: 'string?', note: 'a grey line after the label, for a row in a list of records: the label drawn as its id; ignored with the default slot' },
    ],
    slots: [
      {
        name: 'default',
        type: 'no props',
        note: 'rich content in place of the label text, such as a name, a colour ramp and a range on a summary bar; `label` stays the accessible name',
      },
      {
        name: 'icon',
        type: 'no props',
        note: 'leading icon; the caller brings its own SVG. A slot rather than an `icon` prop because a prop implies an icon vocabulary and the kit ships none: @mdi/js path strings drop straight in',
      },
      {
        name: 'trailing',
        type: 'no props',
        note: 'trailing affordance after the label: a dropdown caret, a disclosure chevron. Decorative and aria-hidden, like #icon: the accessible name stays exactly `label`, so a caret can never become the thing a screen reader reads. State a menu trigger needs to announce (aria-expanded) belongs on the button at the call site, since only the caller knows what is open',
      },
    ],
    emits: [{ name: 'click', type: '[]' }],
  },
  {
    id: 'file-drop',
    name: 'FileDrop',
    subpath: '@aether/ui-kit/controls/file-drop',
    group: 'Forms',
    blurb: 'A file chooser in a zone that takes dropped files.',
    detail:
      'A real `<input type="file">` stays the control: Tab reaches it, Enter and Space open the chooser, and `label` names it; a label in the button look opens it by pointer. Files dropped on the zone emit the same `choose` as a choice, the first only unless `multiple`, and the zone takes the selection colour while files are held over it. The names given are read out by a polite live region. `accept` is a hint to the chooser and does not filter a drop, so the caller checks what it is given. `open()` opens the chooser from a menu item elsewhere.',
    props: [
      { name: 'label', type: 'string', note: "the opener's words and the input's accessible name" },
      { name: 'accept', type: 'string?', note: "the input's accept: '.json,application/json'" },
      { name: 'multiple', type: 'boolean?', note: 'several files at once; without it a choice or a drop gives the first file' },
      { name: 'dropText', type: 'string?', note: "words in the zone beside the opener: 'or drop a file here'" },
      { name: 'disabled', type: 'boolean?', note: 'out of the tab order; a drop gives nothing' },
    ],
    emits: [{ name: 'choose', type: '[files: File[]]', note: 'a choice or a drop; never empty' }],
    exposed: [{ name: 'open()', type: '() => void', note: "opens the chooser; call it inside the user's press" }],
  },
  {
    id: 'filter-rail',
    name: 'FilterRail',
    subpath: '@aether/ui-kit/controls/filter-rail',
    group: 'Controls',
    blurb: 'A labelled rail of toggle-chip groups, with clear-all and a hidden-count readout.',
    detail:
      'A rail of Chip rows, one per facet. The groups and their selections are data, and a toggle reports which group it came from so a host can route it without tracking positions.',
    props: [
      { name: 'groups', type: 'FilterGroup<V>[]', note: '{ key, label, options, selected: Set<V> }' },
      { name: 'hiddenCount', type: 'number?', note: 'shown as "N hidden" when non-zero' },
      {
        name: 'orientation',
        type: "'vertical' | 'horizontal'?",
        note: 'sidebar rail vs header bar; default vertical',
      },
    ],
    emits: [
      { name: 'toggle', type: '[groupKey: string, value: V]' },
      { name: 'clear', type: '[]' },
    ],
  },
  {
    id: 'search-field',
    name: 'SearchField',
    subpath: '@aether/ui-kit/controls/search-field',
    group: 'Controls',
    blurb: 'Search input with a clear button that appears only once there is something to clear.',
    detail:
      'A search input with a clear button that appears once there is something to clear. Clearing returns the caret to the field. `focus()` is exposed so a host shortcut need not reach into the DOM. `id`, `aria-*`, `inputmode`, `enterkeyhint`, `name`, `autocomplete`, `readonly`, `required`, `form` and `list` reach the input; the rest stay on the box.',
    props: [
      { name: 'modelValue', type: 'string', note: 'the query: the caller owns it' },
      { name: 'placeholder', type: 'string?', note: "default 'Search…'; also the input's accessible name, unless the caller passes `aria-label` or `aria-labelledby`" },
    ],
    emits: [{ name: 'update:modelValue', type: '[value: string]', note: "v-model; '' when the clear button is pressed" }],
    slots: [{ name: 'icon', type: 'no props', note: 'a leading icon inside the box before the text, the caller’s own markup, in the soft ink and aria-hidden; a press on it focuses the input. None by default' }],
  },
  {
    id: 'player',
    name: 'Player',
    subpath: '@aether/ui-kit/controls/player',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb:
      'Controlled playback bar: play/pause/replay, scrub, speed presets, position readout.',
    detail:
      'Playback controls: play and pause, a scrub bar, a speed cycle and a time read-out. Unit-agnostic: the same bar drives simulation seconds or calendar days. Scrubbing pauses and resumes around the drag, so a drag and a running clock never both write the playhead. For a spoken text, `marks` takes the seek line\'s arrows from one sentence to the next, `valueText` says where the playhead is, a bound `captions` draws a captions toggle, and `labels` names every control in the caller\'s words. `live` marks a result still arriving with a pulsing dot and its word at the bar\'s start.',
    props: [
      { name: 'current', type: 'number', note: 'playhead position: caller owns the clock' },
      { name: 'duration', type: 'number' },
      { name: 'playing', type: 'boolean' },
      { name: 'speed', type: 'number?' },
      { name: 'speeds', type: 'number[]?', note: 'selectable presets' },
      { name: 'phase', type: "'play' | 'precompute' | 'estimate'?", note: "'precompute' shows a progress bar while building; 'estimate' a card with Start and Cancel before it" },
      { name: 'precomputePct', type: 'number?' },
      { name: 'timeLeft', type: 'string?', note: "how long the compute has left, in the caller's words, after the percent while it precomputes" },
      { name: 'estimate', type: 'string?', note: "how long the compute will take, in the caller's words, on the estimate card" },
      { name: 'stepped', type: 'boolean?', note: 'whole steps from 1 to duration: Previous and Next around play, a seek line that moves a step at a time' },
      { name: 'countLabel', type: '(n: number, total: number) => string?', note: 'the count beside a stepped seek line; default `3 of 10`' },
      { name: 'format', type: '(t: number) => string?', note: 'override the readout formatting' },
      {
        name: 'speedMode',
        type: "'cycle' | 'presets' | 'none'?",
        note: "one stepping button vs the whole ladder; 'none' draws no speed control",
      },
      { name: 'speedLabel', type: '(s: number) => string?', note: 'e.g. ½× instead of 0.5×' },
      { name: 'stoppable', type: 'boolean?', note: 'render the dismiss button; default true' },
      { name: 'computeLabel', type: 'string?', note: 'text beside the precompute bar' },
      { name: 'disabled', type: 'boolean?', note: 'every button and the scrubber; a drag already begun still ends with scrub-end' },
      { name: 'labels', type: 'Partial<PlayerLabels>?', note: "the controls' accessible names in the caller's words: play, pause, replay, seek, speed, stop, captions; and live, the live mark's word" },
      { name: 'captions', type: 'boolean?', note: 'v-model:captions; bound, a captions toggle is drawn, pressed while on' },
      { name: 'marks', type: 'number[]?', note: "the starts of the timeline's parts; the seek line's arrows go from one to the next, Home and End to the ends" },
      { name: 'markGrace', type: 'number?', note: "default 1; how far into a part a back arrow goes to its start rather than the part before" },
      { name: 'valueText', type: '(current: number, duration: number) => string?', note: 'the seek line\'s value as read out: "0:12 of 1:00"' },
      { name: 'live', type: 'boolean?', note: "what plays is still arriving: a live mark at the playing bar's start, a pulsing dot and `labels.live` (default Live), as a bare live Badge" },
    ],
    emits: [
      { name: 'toggle', type: '[]' },
      { name: 'seek', type: '[t: number]' },
      { name: 'set-speed', type: '[s: number]' },
      { name: 'stop', type: '[]' },
      { name: 'scrub-start', type: '[]' },
      { name: 'scrub-end', type: '[]' },
      { name: 'update:captions', type: '[on: boolean]', note: 'the captions toggle' },
      { name: 'start', type: '[]', note: "Start on the estimate card; starting the compute is the caller's" },
    ],
    slots: [
      { name: 'previous', type: 'no props', note: 'replaces the ‹ glyph of a stepped bar' },
      { name: 'next', type: 'no props', note: 'replaces the › glyph of a stepped bar' },
      {
        name: 'play',
        type: '{ playing: boolean; atEnd: boolean }',
        note: 'replaces the ▶/❚❚/⟲ glyph. Scoped, so the caller renders the right icon for the state without tracking it',
      },
      { name: 'stop', type: 'no props', note: 'replaces the ✕ glyph' },
      { name: 'captions', type: 'no props', note: 'replaces the CC on the captions toggle' },
    ],
  },
  {
    id: 'property-editor',
    name: 'PropertyEditor',
    subpath: '@aether/ui-kit/property-editor',
    group: 'Forms',
    core: '@aether/ui-kit/property-editor/core',
    blurb: 'Schema-driven form: bind a FieldDescriptor[], get an editor.',
    detail:
      'A form rendered from a `FieldDescriptor[]`, which is what makes it worth using: the field set can change at runtime (a different shape, a conditional field) without a template per case. It composes the kit\'s standalone controls for each type, and coercion and validation live in a framework-free engine.',
    props: [
      { name: 'fields', type: 'FieldDescriptor[]', note: '{ key, label, type, options?, … }' },
      { name: 'modelValue', type: 'FieldValues', note: 'a plain record' },
      {
        name: 'labelPlacement',
        type: "'above' | 'inside'?",
        note: "default 'above'; 'inside' only moves the five boxed types",
      },
    ],
    emits: [
      { name: 'update:modelValue', type: '[values: FieldValues]' },
      { name: 'change', type: '[key: string, value: unknown]', note: 'per-field, for undo hooks' },
    ],
  },
  {
    id: 'network-graph',
    name: 'NetworkGraph',
    subpath: '@aether/ui-kit/viz/network-graph',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core',
    blurb: 'Force-directed graph over an SVG renderer.',
    detail:
      'A force-directed node graph: pan, zoom, and drag a node to place it. `nodeDown` reports the press on a node, the one that starts a drag included. The layout is a framework-free core, so the maths is usable without the component.',
    props: [
      {
        name: 'mapping',
        type: "'fit' | 'direct'?",
        note: "default 'fit', which refits every frame; 'direct' draws 1:1 so a drag tracks the cursor",
      },
      { name: 'nodes', type: 'GNode[]', note: '{ id, pos: number[], label?, color?, r? }' },
      { name: 'edges', type: 'GEdge[]', note: '{ a, b, w? }' },
      { name: 'width', type: 'number?' },
      { name: 'height', type: 'number?' },
      { name: 'running', type: 'boolean?', note: 'default true: the component owns the sim' },
      { name: 'selection', type: 'string | null?' },
      { name: 'neighbors', type: 'Set<string> | null?', note: 'emphasise a neighbourhood' },
      {
        name: 'zoomable',
        type: 'boolean?',
        note: 'default false: wheel/pinch zoom, from 0.25 to 6 times, background-drag pan. Off by default because a graph that eats the wheel is hostile inside a scrolling page.',
      },
    ],
    emits: [
      { name: 'nodeDown', type: '[id: string, x: number, y: number]', note: 'on the press, so the press that starts a drag fires it too' },
      {
        name: 'drag',
        type: '[id: string, x: number, y: number]',
        note: 'world coords: the view transform is already inverted, so a drag lands under the cursor at any zoom',
      },
      { name: 'zoom', type: '[k: number]', note: 'current scale, after every zoom' },
      {
        name: 'nodeHover',
        type: '[id: string, clientX: number, clientY: number]',
        note: 'on entry and on every move while it stays there. The kit does not own tooltip content; only you know what a node means, so you render the card.',
      },
      { name: 'nodeLeave', type: '[]' },
    ],
    exposed: [
      { name: 'zoomIn()', type: '() => void' },
      { name: 'zoomOut()', type: '() => void' },
      { name: 'zoomFit(pad?)', type: '(pad?: number) => void', note: 'scales the content box into the viewport; undoes a pan too' },
      { name: 'zoomAt(x, y, factor)', type: '(x, y, factor) => void', note: 'zoom about a point in viewBox coords' },
      { name: 'zoom', type: 'Ref<number>', note: 'the current scale' },
    ],
  },
  {
    id: 'gantt',
    name: 'Gantt',
    subpath: '@aether/ui-kit/viz/gantt',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core/gantt',
    blurb: 'Controlled timeline: lanes, spans, points and anchors in day-index space.',
    detail:
      'A timeline of bars in lanes. Drag to move, edge handles to resize, double-click a lane to create. It emits deltas in day indices and never touches dates, so the caller keeps its own calendar.',
    props: [
      {
        name: 'weekLabels',
        type: '{ day: number; label: string }[]?',
        note: 'a caption at each given day along the spine, the strip at the top',
      },
      { name: 'items', type: 'GanttItem[]', note: '{ id, start, end?, type, status, anchor? }' },
      { name: 'lanes', type: 'GanttLane[]', note: '{ type, name, color, wash }' },
      { name: 'ppd', type: 'number', note: 'pixels per day: the zoom control' },
      { name: 'ndays', type: 'number' },
      { name: 'currentDay', type: 'number | null?', note: 'draws the today marker' },
      { name: 'selection', type: 'string | null?' },
      { name: 'markers', type: '{ day, label }[]?', note: 'month lines' },
      { name: 'weekends', type: 'number[]?' },
      { name: 'weekdays', type: 'number[]?' },
    ],
    emits: [
      { name: 'select', type: '[id: string]' },
      {
        name: 'dragStart',
        type: '[id: string]',
        note: 'once, before the first move: snapshot here',
      },
      { name: 'move', type: '[id, start, end | null]' },
      { name: 'resize', type: "[id, edge: 'l' | 'r', value]" },
      {
        name: 'dragEnd',
        type: '[id: string]',
        note: 'once, when a moved gesture ends: persist here',
      },
      { name: 'newAt', type: '[day: number, type: string]' },
      {
        name: 'expandDay',
        type: '[day: { t: string; i: number } | null]',
        note: 'many one-day items on the same date; null closes the expansion',
      },
    ],
  },
  {
    id: 'chat-panel',
    name: 'ChatPanel',
    subpath: '@aether/ui-kit/controls/chat-panel',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A message log and compose box: plain by default, with markdown and reference chips when asked.',
    detail:
      'A message log with a composer. Messages are data: a role, optional references, a queued state for anything not yet sent. Rendering only; the caller owns what sending does. By default a message is plain text and the box offers Queue, Send and Apply reply. `rich` reads a reply as markdown with `{{scope:path}}` reference chips, draws marks, and follows and announces a message that is still arriving. Slots add what a caller needs around that: its own entries, an addition to a message, a part above the box, its own actions.',
    props: [
      {
        name: 'messages',
        type: 'E[], E extends ChatEntry',
        note: "a text message { role: 'you'|'reply'|'sys', text, queued?, refs?, streaming?, marks? }, or an entry of the caller's own { kind } for the entry slot",
      },
      { name: 'modelValue', type: 'string', note: 'the compose box: caller owns it' },
      { name: 'placeholder', type: 'string?' },
      { name: 'queueLabel', type: 'string?', note: "default 'Queue'" },
      { name: 'sendLabel', type: 'string?', note: "default 'Send'" },
      { name: 'applyLabel', type: 'string?', note: "default 'Apply reply'" },
      { name: 'replyLabel', type: 'string?', note: "the word printed over a reply; default 'reply'" },
      { name: 'historyLimit', type: 'number?', note: 'most recent N rendered; default 50' },
      { name: 'shortcut', type: "'queue' | 'send'?", note: "what Ctrl/Cmd+Enter asks for; default 'queue'" },
      { name: 'rich', type: 'boolean?', note: 'markdown, chips, marks, and a message that arrives; the two props below are read only here' },
      { name: 'resolveRef', type: '(ref: string) => RefChipData | null?', note: 'called while rendering for each {{scope:path}}; null draws the warning chip, and so does every reference when it is not given' },
      { name: 'refScopes', type: 'ReferenceScopes?', note: "the scopes drawn as chips; default { indexed: ['m', 'p', 'r'], bare: ['c', 's'] }. A scope outside the list is plain text" },
      { name: 'disabled', type: 'boolean?', note: 'the box and the three buttons it draws; the log stays readable, and the actions slot is the caller’s to disable' },
    ],
    emits: [
      { name: 'update:modelValue', type: '[value: string]' },
      { name: 'queue', type: '[]', note: 'Queue button, or Ctrl/Cmd+Enter in the textarea' },
      { name: 'send', type: '[]', note: "Send button, or Ctrl/Cmd+Enter when `shortcut` is 'send'" },
      { name: 'apply-reply', type: '[]' },
      { name: 'open-ref', type: '[ref: string]', note: 'a reference chip was clicked; ref is scope:path' },
    ],
    slots: [
      { name: 'empty', type: 'no props', note: "the caller's copy for an empty log; the kit ships no default wording" },
      { name: 'entry', type: '{ entry }', note: "an entry of the caller's own kind, drawn where it stands in the log" },
      { name: 'message-extra', type: '{ message }', note: 'inside each text message' },
      { name: 'above-compose', type: 'no props', note: 'between the log and the compose box' },
      { name: 'actions', type: 'no props', note: 'in place of the three buttons and the queued count' },
    ],
    exposed: [
      { name: 'focus()', type: '() => void', note: 'for an "ask about this" shortcut that prefills modelValue and jumps to the box' },
      { name: 'announce(text)', type: '(text: string) => void', note: "a line to the panel's one live region, which a rich log draws" },
    ],
  },
  {
    id: 'chat-ref-chip',
    name: 'ChatRefChip',
    subpath: '@aether/ui-kit/controls/chat-ref-chip',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'One reference as a chip: the value, its unit and where it came from.',
    detail:
      'What an app resolved a `{{scope:path}}` to, drawn as a button. ChatPanel draws one for each reference in a rich reply, and a caller draws one in an entry of its own. A reference the app could not resolve says so in words and with a dashed border. A click asks; the chip never navigates or resolves anything.',
    props: [
      { name: 'reference', type: 'string', note: 'the reference as scope:path; what open carries back' },
      { name: 'data', type: 'RefChipData | null', note: 'what the app resolved it to; null draws the warning chip' },
    ],
    emits: [{ name: 'open', type: '[reference: string]' }],
  },
  {
    id: 'toast',
    name: 'Toast',
    subpath: '@aether/ui-kit/controls/toast',
    group: 'Controls',
    blurb: 'Transient status pill that fades itself out.',
    detail:
      'A transient message. It clears itself 1700 ms after it is shown, a new message restarting the timer, and the caller owns the message it shows. With an `action` it is a card on the surface with the message then a button, such as Undo: it takes clicks on itself, stays up 5000 ms, and does not clear while the pointer is on it or the focus is in it.',
    props: [
      { name: 'modelValue', type: 'string', note: 'the message; empty string = hidden' },
      { name: 'action', type: 'string?', note: 'the label of a button after the message; a press emits `action` and clears the toast' },
    ],
    emits: [
      {
        name: 'update:modelValue',
        type: '[value: string]',
        note: "emits '' when the toast clears (1700 ms, or 5000 ms with an action, after the message arrives), so the caller's state stays authoritative",
      },
      { name: 'action', type: '[]', note: 'the action button was pressed; the toast then clears' },
    ],
    slots: [{ name: 'icon', type: 'no props', note: "the action button's leading icon, the caller's own markup" }],
  },
  {
    id: 'gallery',
    name: 'Gallery',
    subpath: '@aether/ui-kit/controls/gallery',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'Sample cards in one section per family: a picture, a title, a line, chips, a foot and a note; or compact tiles.',
    detail:
      'A card is a list item with a button inside it, so a `note` can sit beside the button as text a reader can select, and a row of `chips` beside it as buttons of their own: quiet while the card rests, raised with the card on hover and on keyboard focus, the chip under the pointer filled with the selection colour. Under touch they keep their resting look. A press on a chip reports `chip`, a press anywhere else on the card `open`. A family with `compact` draws its items as tiles of a small drawing or icon and a short title, sharing one row; a tile too narrow for the two side by side draws the drawing over the title, and a phone sets them three to a row. The page around it stays the caller\'s: its head, whether it scrolls as a page or as a layer, what closes it, and any way in that is not a sample. The picture stands on `--aether-gallery-ground`.',
    props: [
      { name: 'families', type: 'readonly GalleryFamily[]', note: 'the sections, in their order; one with no items is left out; `compact` draws its items as tiles' },
      {
        name: 'items',
        type: 'readonly GalleryItem[]',
        note: '`picture` is the address for the theme in force, or `icon` a path in its place; `chips` are ChipOption rows under the line; an item whose familyis not listed is not shown',
      },
      { name: 'firstChipOpens', type: 'boolean?', note: "a card press opens its first chip: it reports `chip` with that chip's value, and the card's hover fills that chip until the pointer is on another; default false, it reports `open`" },
    ],
    emits: [
      { name: 'open', type: '[id: string]', note: 'the id of the item whose card or tile was pressed' },
      { name: 'chip', type: '[id: string, chip: string]', note: "the item's id and the value of its chip that was pressed" },
    ],
    slots: [{ name: 'drawing', type: '{ item: GalleryItem }', note: "a compact tile's drawing, for an item with no `icon`: the caller's own small SVG" }],
  },
  {
    id: 'progress-overlay',
    name: 'ProgressOverlay',
    subpath: '@aether/ui-kit/controls/progress-overlay',
    group: 'Overlays',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A full-page card for work the app must wait on, shown through the deferred flag.',
    detail:
      'Quick work never shows the card, and once shown it stays long enough to read. It is not a modal: Tab still reaches the page behind it, and there is no focus trap, scroll lock or Escape, so an app that must block its page makes its own content inert while this shows. It is `position: fixed` and outside the top layer, so it goes where no ancestor sets a transform, a filter or `contain`. For a modal, use Dialog.',
    props: [
      { name: 'open', type: 'boolean', note: 'the work is running; the raw flag, which goes through the deferred flag' },
      { name: 'aside', type: 'boolean?', note: 'takes the card away at once while true, without waiting out its minimum time' },
      { name: 'cover', type: "'page' | 'container'?", note: "'page' (the default) covers the window; 'container' its nearest positioned ancestor, one pane, the card sized to it" },
      { name: 'label', type: 'string', note: "the title, and the bar's accessible name" },
      { name: 'subject', type: 'string?', note: 'what is being worked on, under the title' },
      { name: 'detail', type: 'string?', note: 'a line of detail under the bar' },
      { name: 'progress', type: 'number | null?', note: 'how far along, from 0 to 1; without it the bar sweeps' },
      { name: 'timeLeft', type: 'string?', note: "the time left in the caller's words, after the bar and in its read-out value" },
      { name: 'stoppable', type: 'boolean?', note: 'shows the stop button' },
      { name: 'stopLabel', type: 'string?', note: "default 'Stop'" },
      { name: 'stopDanger', type: 'boolean?', note: 'draws the stop button in the danger tone' },
    ],
    emits: [{ name: 'stop', type: '[]', note: "the stop button was pressed; stopping the work is the caller's" }],
    slots: [{ name: 'mark', type: 'no props', note: 'one decorative figure above the title, hidden from a screen reader' }],
  },
  {
    id: 'scrim',
    name: 'Scrim',
    subpath: '@aether/ui-kit/controls/scrim',
    group: 'Overlays',
    blurb: 'A dimmed layer behind a floating panel that closes the panel when pressed.',
    detail:
      'A click-away layer for a panel that floats over the page: a button named by `label`, which asks to close on a press. It traps no focus and makes nothing inert, so Tab still reaches the page; a panel that must block its page is a Dialog. The caller renders it with the panel, handles Escape, and places it with `--aether-scrim-inset` (default 0) and `--aether-scrim-layer` (default auto). The tint is `--aether-scrim`, set by the theme.',
    props: [{ name: 'label', type: 'string', note: 'the accessible name: what a press closes' }],
    emits: [{ name: 'close', type: '[]', note: "a press asks to close; closing the panel is the caller's" }],
  },
  {
    id: 'legend',
    name: 'Legend',
    subpath: '@aether/ui-kit/viz/legend',
    group: 'Visualization',
    blurb: 'What the colour on a drawing means, for one field.',
    detail:
      'A ramp from the same colour list the drawing colours from, with the numbers the caller has formatted under it. A field that is zero everywhere or has no finite range has no ramp: `state` says which, and `note` is the sentence in its place, in the caller\'s words. A panel around it stays the caller\'s, and one legend is one field, so several stack. `rows` are line samples with their labels, for a LinePlot\'s lines: each style is drawn by the stroke the plot draws it with.',
    props: [
      { name: 'label', type: 'string', note: "the field's name" },
      { name: 'unit', type: 'string?', note: 'drawn apart from the name' },
      { name: 'stops', type: 'string?', note: 'the colour stops as CSS, as linear-gradient takes them; required unless `rows` are given' },
      { name: 'rows', type: 'readonly LegendRow[]?', note: "{ label, color, style }: a line sample and its label, drawn as LinePlot draws that style; `state` is read only without rows" },
      { name: 'ticks', type: 'readonly string[]?', note: 'text the caller has formatted, spread from the left end to the right end' },
      { name: 'state', type: "'ramp' | 'zero' | 'nonfinite'?", note: "default 'ramp'; the other two draw `note` and no bar" },
      { name: 'note', type: 'string?', note: 'the sentence for `zero` and `nonfinite`; without one the legend names the field and stops' },
      { name: 'noValueColor', type: 'string?', note: 'the colour the drawing gives a value the ramp cannot place, shown as a swatch' },
      { name: 'noValueKey', type: 'string?', note: 'the words beside that swatch under a ramp' },
    ],
  },
  {
    id: 'line-plot',
    name: 'LinePlot',
    subpath: '@aether/ui-kit/viz/line-plot',
    group: 'Visualization',
    core: '@aether/ui-kit/viz/core/plot',
    blurb: 'Lines of points against two axes, read by pointer, finger and keys.',
    detail:
      'Each series is its points in the order the line joins them, broken where a point is not a number. The axes hold the data and 0, their ends on clean ticks; `zero: false` holds the data alone and `range` fixes the ends. The mouse reads the nearest point and a click picks it; a finger scrubs across; the arrow keys walk the points series by series and Enter picks. The marker at `at` is the app\'s to move. Given `playhead`, a place along one series counted in points, the plot draws a playhead a person seeks as a v-model: a click or a mouse drag puts it on the nearest point of its series, a finger by a tap or a scrub, and the arrow keys, Home and End step it. The plot is then a slider. It fills its holder\'s width and redraws when that changes. A screen reader gets every point as a table.',
    props: [
      { name: 'series', type: 'readonly LineSeries[]', note: '{ id, label, points: { x, y }[], style?, color? }; a series without a colour takes the next of SERIES_COLORS' },
      { name: 'x', type: 'PlotAxisSpec', note: '{ label, unit?, range?, zero? }' },
      { name: 'y', type: 'PlotAxisSpec', note: '{ label, unit?, range?, zero? }' },
      { name: 'marks', type: 'readonly PlotMark[]?', note: '{ x, y, label }: a dot with its label' },
      { name: 'references', type: 'readonly PlotReference[]?', note: '{ y, label }: a line across' },
      { name: 'format', type: '(value: number) => string?', note: 'the text of a number on the ticks, in the tip and in the table; default String' },
      { name: 'height', type: 'number?', note: "in pixels; without it the height is the width over `aspect`; in the diagram variant the box's height, default 52" },
      { name: 'aspect', type: 'number?', note: 'width over height; default 1.6' },
      { name: 'at', type: 'PlotPlace | null?', note: '{ series, index }: where the marker stands, held by the app' },
      { name: 'playhead', type: 'number | null?', note: 'v-model:playhead; the place along `playheadSeries` in points, 2.5 halfway from the third to the fourth; null for none' },
      { name: 'playheadSeries', type: 'string?', note: 'the id of the series the playhead runs along; default the first' },
      { name: 'ariaLabel', type: 'string?', note: 'the plot\'s name and its table\'s caption; default "<y label> against <x label>"' },
      { name: 'noValue', type: 'string?', note: 'what the table says for a number that is not one; default "no value"' },
      { name: 'values', type: 'boolean?', note: "default false; prints each line's value at both ends and at its peak, the point of the largest size, beside a dot, in the kit's result figures; the hover read-out is unchanged" },
      { name: 'variant', type: "'line' | 'diagram'?", note: "default 'line'; 'diagram' is a member diagram with no axes: the label and unit above a box, the zero line across its middle, the area to zero tinted by sign; with values it prints the peak in the box, a larger dot in the peak tone with its value beside it in bold, and the two end values under the box, an end that is the peak in both places" },
    ],
    emits: [
      { name: 'read', type: '[place: PlotPlace | null]', note: 'the point under the pointer or reached by a key, or null' },
      { name: 'pick', type: '[place: PlotPlace]', note: 'a click, a finger\'s scrub, or Enter or Space on the point read' },
      { name: 'update:playhead', type: '[position: number]', note: 'the place sought, a whole number of points; the app moves the playhead by answering' },
    ],
    slots: [{ name: 'tip', type: '{ series, index, point, x, y }', note: 'the box beside the point read; `x` and `y` are its numbers as text with units' }],
  },
  {
    id: 'icon',
    name: 'Icon',
    subpath: '@aether/ui-kit/controls/icon',
    group: 'Controls',
    blurb: 'An icon drawn from an SVG path string on a 24 by 24 grid.',
    detail:
      'The kit ships no icon set: the app imports its own path strings (the form `@mdi/js` exports) and hands one over, so the set stays the app\'s dependency and nothing unused is bundled. Sized 1em by default, so it follows the text or the button it sits in. With no `label` it is decoration and hidden from a screen reader; with one it is an image of that name.',
    props: [
      { name: 'path', type: 'string', note: "the path's `d`, on a 24 by 24 grid" },
      { name: 'size', type: 'number | string?', note: 'width and height as a CSS length; a number is pixels; default 1em' },
      { name: 'label', type: 'string?', note: 'accessible name; omit it where the words beside the icon already name it' },
    ],
  },
  {
    id: 'record-field',
    name: 'RecordField',
    subpath: '@aether/ui-kit/records/field',
    group: 'Forms',
    core: '@aether/ui-kit/records/core',
    blurb: "One field of a record, in the control its declaration calls for, in the app's units.",
    detail:
      "The field comes from `formFields`, which reads the app's declaration of a kind of record: a number with its unit, three numbers, a choice, a flag, a set of switches, a list of references, a table of rows, a free text, or JSON for the rest. A value is given on Enter or on leaving the field, and only when it differs from the record's. A number is typed in the unit shown and given as the record stores it. What cannot be read is answered in words through `invalid`, and nothing is given; Escape puts back what was typed and not given.",
    props: [
      { name: 'field', type: 'FieldView', note: "one of formFields' fields: its name, label, control and rules" },
      { name: 'value', type: 'Json | undefined', note: 'what the record holds; undefined where it holds nothing' },
      { name: 'units', type: 'Units?', note: "how a quantity is shown and stored; default the stored units, unconverted" },
      { name: 'issue', type: 'string?', note: "words of a refusal, shown beside the control, which they describe" },
      { name: 'placeholder', type: 'Json?', note: 'a value shown greyed where a number, a text or a box of three holds no text; never given' },
    ],
    emits: [
      { name: 'commit', type: '[value: Json]', note: 'the value to give the record, already in its stored units' },
      { name: 'invalid', type: '[words: string]', note: 'what was typed cannot be the value, and why' },
      { name: 'open', type: '[id: string]', note: 'the link beside a choice of another record was pressed' },
      { name: 'restored', type: '[]', note: 'Escape put back a value typed and not given' },
    ],
    exposed: [{ name: 'flush()', type: '() => void', note: 'gives what is typed and not yet given; a form calls it on every field before it saves' }],
  },
  {
    id: 'record-table',
    name: 'RecordTable',
    subpath: '@aether/ui-kit/records/table',
    group: 'Forms',
    core: '@aether/ui-kit/records/core',
    blurb: 'The records of one kind as a table, for changing many at once.',
    detail:
      "A row per record and a column per field it can edit in a cell, numbers in the app's units. A cell gives its value on Enter or on leaving it. Rows ticked in the first column change together, and lines pasted into a cell go one to a row; the app's `run` takes the values, one per row, and answers null where it took them all, or the row and the words of its refusal. A change goes to every row or to none. With no `run`, or `editable` false, it shows rows only, as a table of results: each cell its text, numbers set right in figures, and no tick column unless `ticks` asks for one. A number field whose schema takes a string too (`anyOf`, the number first) shows the words a record gives in place of a number, set right in the soft ink. Only the rows in sight are drawn, so a thousand rows scroll as ten do.",
    props: [
      { name: 'kind', type: 'KindDecl', note: "the app's declaration of the kind; its fields make the columns" },
      { name: 'rows', type: 'readonly Row[]', note: '{ id, record }, every record of the kind, those the search hides among them' },
      {
        name: 'run',
        type: '(field, values: readonly RowValue[], column: TableColumn) => CellRefusal | null?',
        note: "takes a change, one value per row, and the column it was made in: a vector's number names its `axis`, and `label` the field and the axis. Answers null, or { row, words }. With none the table shows rows only",
      },
      { name: 'units', type: 'Units?', note: 'how a quantity is shown and stored' },
      { name: 'optionsOf', type: '(column, row?) => readonly string[]?', note: "what a choice column offers; default the column's own values" },
      { name: 'editable', type: 'boolean?', note: 'cells take changes, where `run` is given; default true. False shows every cell as its text, numbers set right' },
      { name: 'ticks', type: 'boolean?', note: 'the tick column; default on where the cells take changes, off where the table shows rows only' },
      { name: 'openId', type: 'string | null?', note: 'the row open in the app, marked and brought into sight' },
      { name: 'query', type: 'string?', note: 'narrows the rows shown' },
      { name: 'empty', type: 'string?', note: 'what the table says where it shows no row' },
      { name: 'textEdited', type: 'boolean?', note: 'free-text columns are edited in their cells; default true' },
      { name: 'idHead', type: 'string?', note: "the head of the column of ids; default 'Id'" },
      { name: 'wrapHeads', type: 'boolean?', note: 'heads wrap at their words within their column; default true. False holds each to one line, cut past 200px with its words in a tooltip' },
      { name: 'onOpen', type: '(id: string) => void?', note: "the `open` listener, as `@open` gives it: where there is one each id is a button that opens its record, else the row's name in plain text" },
      { name: 'ticked', type: 'ReadonlySet<string>?', note: 'v-model:ticked; the rows ticked, by id' },
    ],
    emits: [
      { name: 'open', type: '[id: string]', note: "a row's id was pressed, to open that record; only where the app listens is an id a button" },
      { name: 'update:ticked', type: '[ticked: ReadonlySet<string>]', note: 'v-model:ticked' },
    ],
  },
  ...PART_PAGES,
]

export const GROUPS: Group[] = ['Controls', 'Overlays', 'Forms', 'Visualization']

/* Alphabetical WITHIN a group, sorted here rather than by hand in the array above; so a new
 * component lands in the right place by being added anywhere, and the rail and the page cannot
 * drift, because both render this one function.
 *
 * Sorted by `name`, the label a reader actually scans, NOT by `id`. The two disagree wherever a
 * name is multi-word: `radio-group`/`RadioGroup`, `search-field`/`SearchField`, `network-graph`/`NetworkGraph`;
 * and sorting by id would put `chat-panel` before `chip` while showing `Chip` before `ChatPanel`,
 * which reads as no order at all.
 *
 * `.sort()` mutates its receiver, and the receiver here is the fresh array `filter()` just made;
 * never COMPONENTS itself. Sorting COMPONENTS in place would reorder the exported array under
 * every other consumer of it. */
export const byGroup = (g: Group) =>
  COMPONENTS.filter((c) => c.group === g).sort((a, b) => a.name.localeCompare(b.name))
export const metaOf = (id: string) => COMPONENTS.find((c) => c.id === id)!
