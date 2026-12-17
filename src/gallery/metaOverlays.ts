/* The gallery pages of the Overlays group. meta.ts spreads these into COMPONENTS, so the rail, the pages and
 * gallery-api.test read them as any other; the rail sorts by name within a group, so where an entry sits here
 * moves nothing on the page. */
import type { CompMeta } from './meta'

export const OVERLAY_PAGES: CompMeta[] = [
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
]
