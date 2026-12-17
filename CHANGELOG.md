# Changelog

A release is a tag, and a tag is never moved. Each entry names what a consumer of that tag sees. Releases before 0.28.0 are
described by their tag messages (`git tag -n`).

## 0.44.0 (2026-12-17)

### Added

- RadioGroup's tiles look takes `size: 'compact'`: each option a square at `--aether-button-height-tool` holding its
  icon or `drawing` alone at `--aether-icon-size-tool`, 4 px apart in a row that wraps where it runs out of room, so
  seven kinds of section stand in one row of a 340 px side pane. The label is the option's accessible name and its
  Tooltip, the `hint` after it; the chosen square keeps the tiles' edge and wash, and the arrows, Home, End and the
  one tab stop are the group's. `columns` still asks for a grid. An option with no drawing shows its label.

### Changed

- An id may hold single spaces between other characters, as a catalogue designation such as `HE 220 A` does. A store
  takes such an id when it is offered, opened from a snapshot or built on one; a reference, a verb's input, `model.read`
  (`box[HE 220 A].Name`), undo and redo reach it, and a record table keys, names, searches, ticks and pastes by it. An
  id is still refused when it is empty or only spaces, starts or ends with a space, holds two spaces in a row, holds any
  other whitespace or a control character, holds a reserved character, starts with `#`, or is `__proto__`. The name of
  a kind, a prefix or a group still holds no space. A control character that is not whitespace, such as U+0007, is
  refused as well; an id could hold one.
- `notAnId(id)` names the one reason an id is refused, as in `'HE  220 A' cannot be an id: it holds two spaces in a
  row`, where it listed every reason an id can be refused.

## 0.43.1 (2026-12-17)

### Fixed

- A Tooltip that keyboard focus opened stays open when the pointer leaves its trigger, for as long as focus stays
  there; Escape, or focus moving on, hides it. A pointer leaving hid it, and so did a trigger moving out from under a
  resting pointer as the page laid out again. A tip the pointer opened still hides when the pointer leaves.

## 0.43.0 (2026-12-17)

### Added

- Switch takes `variant` (`'pill' | 'slim'`, default `'slim'`). `slim` draws a 32 by 16 px track with a 12 px knob in
  a 38 by 24 px room: the pill's width, and the 24 px height WCAG 2.5.8 asks of a pointer target, 2 px taller than the
  pill's 22. A press anywhere in that room toggles it. Its focus ring follows the drawn track; read-only and disabled
  keep their looks. `pill` draws the 38 by 22 px track with an 18 px knob.
- Checkbox takes `variant` (`'key' | 'round' | 'square'`, default `'key'`). `round` and `square` draw a circle or a
  square box: a flat ring off, in the well's ring colour and at full ink under the pointer, and on the key's light
  without its lift, with a check in the dot's ink drawn along its path. Partly on keeps the key's dimmed light and bar.
  Keyboard, the focus ring on the box, disabled and a forced palette are as for the key. Unset, a Checkbox draws as it
  did.
- `--aether-stale-opacity` and the classes `aether-stale` and `aether-stale-fade`: content kept on screen that no longer
  matches what it was made from, such as a result shown while its model is edited, is dimmed toward the ground it
  stands on. One value serves a light and a dark theme, and a theme may set its own. The content stays readable and
  still takes the pointer. The default, 0.5, takes text under the 4.5:1 contrast WCAG 1.4.3 asks of text, which marks
  it as not current. Content that keeps `aether-stale-fade` in both states fades over 200 ms as it goes stale and as it
  comes back; without it the change is at once, both ways.

### Changed

- DEFAULT MOVED: a Switch with no `variant` draws slim, a 32 by 16 px track in a 38 by 24 px room, where it drew the
  38 by 22 px pill. Every host that renders a Switch without a `variant`, PropertyEditor's, RecordField's and
  RecordTable's switches included, changes look and takes 2 px more height. `variant="pill"` draws the pill as before.
- A one-line TextField without a suffix or an icon makes no computed values when it mounts; its look, its attributes and
  its mount time as measured are the same.

### Fixed

- A Menu taller than the window stays inside it and scrolls. The surface is never taller than the window, and where it
  fits whole on neither side of its trigger it fills the side with room and scrolls there; a menu that fits opens where
  it did. A host that capped `.aether-menu` with a `max-height` and an `overflow` of its own can drop that rule.
- A Tooltip stands down while a popup its trigger opened is open, wherever the trigger sits in the Tooltip's slot. It
  did so only when the slot's first element carried `aria-expanded`, so a menu button wrapped in a span of the host's
  kept its tip over the open menu on hover and on focus. Any element of the slot that carries `aria-expanded="true"`
  counts, so an open tree or combobox inside a group a Tooltip wraps keeps the tip down for the whole group.
- A Tooltip describes the control in its slot where the host wraps it, such as a Button inside a span, and its surface
  is anchored there: `aria-describedby` and the anchor name go on the slot's first element that takes focus, or else on
  the first element inside it that does. They went on the slot's first element, so a Button wrapped in a span was read
  with no description and the tip was anchored to the span.
- A Tooltip opens on none of the focus a popup hands back to its trigger as it closes, such as a Menu's after Escape or
  a pick; the next focus the trigger takes opens it. It opened there, over what the pick had just done. The focus may
  come before the trigger's `aria-expanded` clears or after it in the same task, in Vue's next tick or a promise
  chain; a focus a popup hands back from a timer opens the tip as any keyboard focus does.

## 0.42.1 (2026-12-15)

### Changed

- DEFAULT MOVED: a SidePane panel's content slides by a transform, and the main area beside it resizes once each way.
  Coming out, the panel takes its width in the host's row at once and its content slides into it over 200 ms; going
  in, the content slides out and the width is given back as the slide ends. A host's main area changes width at the
  start of an open and at the end of a close, once each, where it changed width on every frame of a 200 ms slide.
  Under `prefers-reduced-motion: reduce` the panel comes and goes at once, as before.
- DEFAULT MOVED: a SidePane panel's ground and edge stand in its room for the whole slide. At the start of an open the
  main area takes its new width at once and the panel's ground and edge appear beside it, with the content sliding in
  over the ground; a close keeps them until the content has slid out.

## 0.42.0 (2026-12-15)

### Added

- Select and Switch take `readonly`: the value is shown and cannot be changed there, in the read-only look TextField
  and NumberField have (the edge in `--aether-field-readonly-edge`, full ink, undimmed, an arrow for the pointer) and
  with `aria-readonly`. A read-only Select opens no list and no key moves its value; its chevron is hidden, its room
  kept. A read-only Switch takes no toggle; its track sits on the surface inside that edge, the knob in the soft ink off
  and the cool on, with no press tint.
- Badge `dotTone` (`'info' | 'success' | 'warning' | 'danger'`) draws its dot, live or still, in a tone of its own: a
  warning dot on a neutral badge. The words keep the badge's tone, a bare neutral badge's the ink-soft. Unset, a neutral
  badge's dot is the info tone and a toned badge's its words' colour, as before.
- Menu items take `hint` and `copy`. `hint` says why an item cannot be picked now: drawn only while the item is
  disabled, as a second line under the label (after `line`) in the soft ink, and read as its description. A disabled
  item with a hint carries `aria-disabled` in place of the native `disabled`, so the arrows and typeahead land on it
  and the reason can be read; it is still never picked. A disabled item without a hint is skipped as before, and
  `focusableItems` counts a hinted disabled item (the new `disabledHint(item)` gives the hint an item draws). `copy` is
  the words a pick puts on the clipboard: the pick still emits `select`, the item says "Copied" with a check or "Not
  copied" with a cross for 1.5 s, as CopyButton does, with the menu open and the outcome in a status region a screen
  reader hears, and the menu then closes with focus on the trigger. Items without either behave as before.
- `--aether-button-filled-shadow` sets the shadow of a Button with `variant="filled"` alone, so a host can lift or
  flatten the buttons of a bar without moving its cards and plain buttons. Its default is `var(--aether-shadow)`, the
  shadow the filled button draws today.
- Select `variant="filled"` draws the field as a filled Button is, for a choice in an app's bar of filled buttons: the
  ground `--aether-button-fill`, the edge the soft line, the shadow `--aether-button-filled-shadow`, and the chosen
  words at the medium weight. A read-only filled Select keeps the read-only edge and hides its chevron, a disabled one
  is dimmed, `size="compact"` stands it at a button's height, and its open list is drawn as any Select's. A Select with
  no variant draws as before.
- `--aether-radiogroup-joined-on-ground` sets the ground of a joined RadioGroup's chosen segment. It lies on the
  surface the other segments are drawn on, so an app that marks a choice in its accent sets a translucent wash there
  (the kit's own is `var(--aether-selected-wash)`). Its default is `var(--aether-panel)`, the ground the chosen segment
  draws today; an option with a tone keeps its tone's wash.
- Disclosure `chevron` (`'start' | 'end'`) sets where the chevron stands in the toggle: `'end'` draws it after the label
  and meta (or the `#head` content), for a "Details" line with its caret after the words, on the button and the
  `native` rendering alike. The default `'start'` keeps it before the label. `--aether-disclosure-chevron-size` sets
  the triangle's height, its width five eighths of it; the default 8px draws the 5 by 8px triangle of today.
- `--aether-field-ground` sets the ground inside the fields' boxes: TextField, NumberField, DateField, Select (the
  field; its open list stays on the surface), Listbox and its sticky group headings, RecordField's box and a read-only
  Switch's track, so the fields of one column agree. `--aether-disclosure-ground` sets a Disclosure card's ground (the
  quiet look draws no card). Both default to `var(--aether-surface)`, the ground they draw on today; a host whose column
  is itself the surface sets them raised or darker. Cards, buttons, menus and DateField's calendar keep the surface.
- TextField and SearchField take an `#icon` slot: a leading icon inside the box before the text, such as a magnifier
  for a search, the caller's own markup (the kit's Icon, an inline SVG) drawn at `--aether-icon-size` in the soft ink,
  10px in from the edge and 8px before the text. It is aria-hidden, as the field keeps its own label, and a press on it
  puts the focus in the input. TextField takes it on one line only; a multiline field takes none. Without the slot
  nothing changes, and SearchField draws no magnifier by default.
- Badge `edged` draws the tone as an edge round words in the ink, on the tone's wash, for a marker where a fill would be
  too loud, such as a refusal beside the box it refuses. A neutral edged badge keeps its own edge and ground, its words
  in the ink. Where `bare` is set too, the badge draws bare.
- RecordTable's `run` is given a third argument, the column the change was made in: for one number of a vector its
  `axis`, and its `label`, which names the field and the axis, so the app's words can name what changed. A run written
  for two arguments works as before.

### Changed

- DEFAULT MOVED: `--aether-field-radius` is `var(--aether-radius)`: the fields round at 8px, the control step of the corner scale, where
  they rounded at 7px. A host that sets `--aether-radius` now sets the fields' corner too; one that wants them apart sets
  `--aether-field-radius`.
- Spinner `size` takes a CSS length as well as a number of px (`size="var(--aether-icon-size)"`); the stroke is an eighth
  of the diameter the browser resolves, rounded to a whole pixel, as a number's is.
- DEFAULT MOVED: FigureLine draws the superscripts that end a value's text, the power of ten `resultText` prints (`2.75×10⁻⁴`), in a
  span of their own at 1.35 times the value's size, so they read at about three quarters of a digit's height where a
  face with no superscripts of its own left them to a fallback at half. The text is unchanged.
- DEFAULT MOVED: RecordTable draws its hints in the kit's Tooltip, where it set a native `title`, so they take the kit's look and the
  keyboard and a finger reach them: a short head's full label, the head then a term (a tab stop, dotted underline), and
  the whole value of a field, a choice or a text its column cuts. A text shown only gives its words only where its 200px
  ceiling cuts them, where it gave them on every cell, and such a text is a tab stop ringed as a term is. A value that
  fits mounts no tooltip, and no element of the table carries `title`. A focused cell keeps its drawing while its value
  comes to be cut or to fit, so focus stays on it. A host that read a head's or a cell's `title` reads the
  `[role="tooltip"]` in that head or cell.
- DEFAULT MOVED: a field declared read only, in RecordField and RecordTable, is drawn in the read-only look where it was disabled: its
  controls take `readonly`, at full ink with the read-only edge, focusable, their text selectable, and they take no
  edit. The buttons that would change it (a preset, adding or removing a row) are not drawn, and a read-only summary
  opens to be read, its toggle named "Show as text". RecordField marks no read-only field "optional".
- DEFAULT MOVED: RecordTable draws a refusal as a chip: a Badge with the new `edged` look (the danger tone's edge on its wash, the
  words in the ink), 11px at weight 650, where it drew 12px words in the danger colour. It is the same alert with the
  same words, and a chip of two lines keeps its row's height.
- DEFAULT MOVED: a RecordTable number column whose field also takes a string (`anyOf` number, then string) shows a string its record
  holds, in the soft ink, set with the numbers, where it showed a blank. In a table that takes changes, Enter on those
  words gives nothing, a typed number is taken, and typed words are refused.
- DEFAULT MOVED: a RecordTable id is a button only where the app listens for `open`; where it does not, the id is the row's name in
  plain text, no tab stop. `idHead` names the head of the ids, "Id" by default. `wrapHeads: false` holds each head to
  one line, cut past 200px with the full label in a tooltip; heads wrap by default, as before.
- DEFAULT MOVED: a Tooltip arms on first use: at mount it draws its surface and wires its description, and hears a pointer coming in, a
  press, focus and the browser's long-press menu. The first of these adds its other listeners and the observer on its
  trigger, and the anchor name goes on the trigger when the tip shows. A table of several hundred tooltips mounts and
  lays out with less work; what a person sees and hears is unchanged.

### Fixed

- A Button with `variant="filled"` and `on` draws as on: the cool edge and the on wash, the wash mixed into the filled
  ground (`--aether-button-fill`), its words in the filled ink at weight 500. It drew as a filled button that is off. A
  filled button that is off, and a warning or danger button that is on, draw as before.
- Select's `repick` no longer throws where the browser does not know the `:open` pseudo-class: there a row picked again
  from a list whose events reach the page emits `repick`, where the click handler threw before.
- A Chip with a count carries a space between the count and its label, so its text and its name read `1 joint` (with
  `countFirst`) and `Material 2`; they read `1joint` and `Material2`. The chip draws as it did.

## 0.41.0 (2026-12-15)

### Added

- Button `variant="filled"` draws the neutral button on a raised ground, `--aether-button-fill` (a step of the ink over
  the surface), edged in `--aether-line`, its words in the ink at weight 500: the actions of an app's bar. A toned
  button keeps its tone's look.
- An `.aether-button-group` joins a Button the kit's Tooltip wraps as it joins a bare one: no edge, corner or shadow of
  its own, the line after it, the tool size and the focus ring inside the strip.
- Chip `countFirst` draws each chip's count before its label, grouped in the reader's locale. Each chip's button carries
  its option's value as `data-value`.
- Badge `dot` draws a still leading dot, the live dot's size and colour with no ring and no breath: a state that holds.
  Badge `wrap` lets its words break onto more lines in a narrow box, the dot on the first.
- Card `accent` (`'info' | 'success' | 'warning' | 'danger'`) draws a 3px rule of the tone down its start edge, its
  start corners square so the rule runs straight, for a notice; Card `dashed` draws its edge dashed in the strong line, for a place something is dropped.
- A `.aether-chip-row` holds pill Chips, Badges and Buttons in one wrap whose every line is a button tall, each item
  mid-line, so a row of count chips stands level with the Button beside it. On a coarse pointer a line is the dense
  floor, the height a pill draws at there.
- Gallery `firstChipOpens`: a press on a card with chips reports `chip` with its first chip's value in place of `open`,
  and the card's hover fills that chip until the pointer is on another. A card with no chips, or a disabled first one,
  reports `open`.
- Button `size="touch"` draws it at `--aether-touch` (44px) with 16px each side, its content centred; an icon alone is a
  square of it.
- TextField `readonly` and NumberField `readonly` draw a read-only look: the text in full ink on the field's surface, the
  edge in `--aether-field-readonly-edge` (`--aether-faint` mixed 85% into the surface), an arrow for the pointer and no
  caret. The field still takes focus and draws its focus edge, so its text can be selected and copied.

### Changed

- DEFAULT MOVED: a Chip with a `tone` is edged in it at rest and draws its count in it (the share of the tone a bare
  Badge's words take), where it showed its tone only while on; a command chip shows it too.
- DEFAULT MOVED: a pill Chip with a `tone` and a `count` (a count chip) sets its words at `--aether-weight-strong` (600),
  as its count is, where they were at the pill's 500.
- DEFAULT MOVED: a primary Button's words are at `--aether-weight-strong` (600), where they took the page's weight.
- DEFAULT MOVED: a Button's `#icon` and `#trailing` slots draw at `--aether-icon-size` (16px) where they drew at 1em of
  the button's words (12.5px), the kit's own Icon included; an icon in a tool group keeps `--aether-icon-size-tool`. A
  button holding an icon, a count or a trailing slot keeps `--aether-button-height` with the larger icon: its inset above
  and below is 2px, where a 16px icon drew it 30px.
- DEFAULT MOVED: a Tooltip breaks a word longer than its widest line, such as a path or a digest, inside the bubble,
  where the word ran past its edge.
- DEFAULT MOVED: a TextField given `readonly` draws the read-only look, where it drew an editable field's edge, pointer
  and caret.
- DEFAULT MOVED: Dialog's close button is a square of `--aether-button-height` (29px) with its mark at
  `--aether-icon-size` (16px), where it was 26px with a 14px mark; on the sheet it is 40px with a mark two pixels larger
  (18px), where it was 36px with 14px. The mark's strokes are 1.6 wide with round ends.

### Fixed

- NumberField `readonly`, as a prop or as the attribute, makes its input read-only: it takes no typing, the wheel and
  the arrow keys do not step it, a press on its arrows does nothing, and the arrows are drawn disabled. The attribute
  stayed on the box, where the input took typing and the arrows stepped. NumberField and SearchField send a caller's
  `readonly`, `required`, `form` and `list` to their input.

## 0.40.0 (2026-12-14)

### Added

- `resultText(value, largest, { column: true })` prints a value of a table's column to the last place of the column's
  largest value, `largest`: the largest keeps its three significant figures and every other value is rounded to the
  same place, so -20.96 beside 46.8 prints -21.0 where alone it prints -21. A zero, noise and a value that rounds to
  zero print 0 at that place with no sign; outside the plain range the column shares the largest's power of ten
  (0.45×10⁵ under 1.23×10⁵). `ResultTextOptions` is exported from the core.
- Player `timeLeft` shows how long the compute has left, in the caller's words, while `phase` is `'precompute'`: after
  the percent beside the bar, in mono figures, where the playing bar shows its time. It takes the words ProgressOverlay's
  `timeLeft` takes; a playing bar draws none.
- ProgressOverlay `cover="container"` lays the overlay over one pane: absolute over its nearest positioned ancestor (the
  caller sets `position: relative` on the pane), the scrim on that box and the card centred in it, no wider than the
  pane leaves room for. `cover="page"`, the default, is the fixed overlay over the window as before.
- Dialog `sheetBelow`: on a window narrower than this many CSS pixels the dialog is a sheet on the window's foot, at any
  placement: the full width, a rule along its top, its top corners at the surface step, a 48 px head with no rule under
  it, and its footer last, its buttons sharing the row at the touch height above the foot's safe area. It rises from the
  foot as it opens, unless reduced motion is asked for, and changes form while open when the window crosses the width.
  The default is 768 (`PANEL_FROM`, where SidePane becomes a sheet); 0 keeps the dialog in its placement at every width.
- `--aether-sheet-shadow`, the shadow a sheet casts up over what it stands on: SidePane's sheet and Dialog's sheet.
- Dialog's sheet draws SidePane's grab handle: a bar 36 × 4 px in `--aether-line-strong`, 8 px under the sheet's top,
  above its head. A drag down on the bar or anywhere on the head but its close button pulls the sheet after the
  pointer; let go past half the sheet's height, it asks to close as the close button does, and short of that it springs
  back. A tap does nothing, and a sheet that is not dismissible does not move. Escape and the close button close it
  from the keyboard.

### Changed

- Dialog is a sheet on the window's foot on a window narrower than 768 px, where it was a box in its placement with a
  16 px gutter each side. A caller that keeps the box there sets `sheetBelow` to 0.
- SidePane's sheet handle is the part Dialog's sheet draws: its bar stands 8 px under the strip's top. With a mouse
  the strip is 20 px and nothing moves; under a coarse pointer the strip is 32 px and the bar is 8 px from its top where
  it was 14 px, in the middle.
- Dialog draws its head, content and footer only while it is open: a closed Dialog leaves an empty `<dialog>` in the
  page, so a query finds no button of a closed one. The slots are drawn at each opening, before the browser shows the
  dialog, and dropped at its close, so state kept inside a slot's own components starts afresh each time.
- TextField with a `suffix` sends a caller's attributes to its input as a TextField without one does: `id`, `aria-*`,
  `name`, `autocomplete`, `maxlength`, `pattern`, `inputmode`, data-* and listeners reach the input, and the box keeps
  only `class` and `style`. A data-* attribute that was on the box is now on the input.

## 0.39.0 (2026-12-14)

### Added

- Select `size="compact"` draws the field at a button's height, text and corner (`--aether-button-height`,
  `--aether-control-font-size`, `--aether-radius`), so it stands level with the buttons beside it, and opens its list
  at that size. Under a coarse pointer it keeps a field's touch size.
- RecordTable shows rows only where it is given no `run`, or `editable` is false: each cell is its text (a choice and a
  text in the words their field declares, a flag as yes or no), a number column is set right in mono figures of one width,
  its head with it, and each cell keeps 12px each side. The Id column stays fixed while the rest scroll sideways, and a
  press on an id still emits `open`.
- RecordTable `ticks` draws or hides the tick column. By default a table that takes changes has one and a table that shows
  rows only has none; with none, Id is the first column.
- Button `variant="link"` draws an action as a link in a line of text: no border, background or shadow, 2px each side, the
  words in `--aether-warm` at `--aether-badge-bare-share` toward the ink, underlined on hover, its icon at
  `--aether-icon-size`, at the height of a button of its size. It is a button to a screen reader, and a link where it has an `href`. A tone is not drawn on it.
- Player `live` draws a live mark at the start of the playing bar, 16px from its edge and 10px before its first button:
  a pulsing dot and the word `labels.live` (default Live), as a bare live Badge draws them. `PlayerLabels` gains `live`.
- Select emits `repick` with the value when the shown row is picked again, by a click or by Enter or Space in the open
  list, and `update:modelValue` stays silent, as the value did not move. It is read where the browser draws the list
  with `appearance: base-select`; a list the platform draws gives the page no event for its rows.

### Changed

- RecordTable `run` is optional. `editable` false draws each cell as its text where it drew a disabled field, and drops
  the tick column unless `ticks` is set.
- Select draws its disclosure as a 16px chevron in `--aether-ink-soft` where the browser draws the field with
  `appearance: base-select`, in place of the triangle that appearance gave it. It still turns over while the list is
  open.
- Player's root names no face and takes the page's, which the live mark's words and the estimate card's take. Its time
  read-out, the precompute label and its buttons are set in mono on themselves, as they were drawn.
- LinePlot's `diagram` variant with `values` prints each line's two end values in a row under its box, the start's
  under the left edge and the end's under the right, in the soft ink and the kit's result figures; the peak keeps its
  place in the box. An end that is the peak is printed in both places. The row adds about 17px under the box, and a
  screen reader reads the values from the plot's table, as before.

## 0.38.0 (2026-12-14)

### Added

- Gallery `chips` on an item draw a row of pill chips under its card's line, each its own target: a press reports
  `chip` with the item's id and the chip's value, and a press anywhere else on the card reports `open`. The chips are
  the kit's command Chips, in a group named by the card's title. They rest quiet, rise with the card on hover and on
  keyboard focus, and the chip under the pointer or the keyboard fills with `--aether-selected`; under touch they keep
  their resting look.
- Gallery `compact` on a family draws its items as tiles: a small drawing or icon and a short title, sharing one row.
  A tile wider than 168px sets the drawing on `--aether-gallery-ground` beside the title; a narrower one sets it over
  the title, and a phone sets the tiles three to a row. A tile draws an item's `icon`, or the new `drawing` slot for an
  item with none.
- RadioGroup tiles take a drawing above the label: an option's `icon`, or the new `drawing` slot, handed the option and
  whether it is chosen, for an option with none. With either, every tile of the group is a figure: the drawing over a
  short label at the control size, centred, with no mark; the chosen tile keeps the doubled edge and the wash of
  `--aether-selected`, and its label stays in the ink. The arrows move the choice as before.
- Menu `text` on an item makes the row words rather than an action: it takes no tab stop, the arrows and typeahead pass
  over it, a press on it picks nothing, and a screen reader reads it where it stands. `'note'` draws the label in the
  soft ink at the size of an item's second line, for a method line or a build line; `'heading'` draws it as a caption
  in capitals over the items that follow.
- Menu `checked` on an item makes it a toggle: a `menuitemcheckbox` whose `aria-checked` gives its state, drawn with a
  check in `--aether-selected` before its label while it is on, and with the check's column kept empty while it is
  off. A pick reports `select` and closes the menu, as any item's does; the caller flips the state.
- Menu's `trigger` slot is handed `id`, the surface's, for a caller's button to name in `aria-controls`.
- A Tooltip and a Menu work on one button: the Tooltip goes inside the Menu's `trigger` slot, around the button. Each
  adds its own name to the button's `anchor-name`, where each set it and the last one took the other's away.

### Changed

- A Gallery card lifted by hover or keyboard focus takes the edge in `--aether-cool` with a 3px ring of
  `--aether-cool-wash` and `--aether-shadow-hover`, where it took the edge in `--aether-cool-soft` alone. A press
  anywhere on a card opens it, beside its chips and under its foot included; its note stays text to select.
- A Tooltip stands down while its trigger's `aria-expanded` is `true`: it hides when the popup opens and shows on
  neither hover nor focus until it closes. When the popup closes onto a trigger that holds keyboard focus, as Escape
  closing a Menu does, the tip shows again.
- A Menu's surface takes `--aether-radius-surface` (12px), where it drew a fixed 9px, and its items take
  `--aether-radius` (8px), where they drew 6px.

### Fixed

- Menu typeahead no longer moves the cursor to a disabled item: it searches only the items the arrows can reach, so
  the next arrow moves on from the focused item.

## 0.37.0 (2026-12-14)

### Added

- AnimatedFigure (`controls/animated-figure`) is a short looping picture under a one-line `caption`. The picture is the
  default slot: an inline SVG the host animates with CSS and colours from the theme's tokens. It pauses while a pointer
  that can hover is over it and while focus is in it; the figure is one tab stop named by its caption, and a pause
  mark shows in its corner while it is paused. Under reduced motion nothing plays: every animation holds the frame
  `stillAt` seconds into the loop (default 0). `holdFrame` is in `controls/core`.

- SidePane (`controls/side-pane`) is a pane beside the main area that changes form with the window: a column from
  1280 px, a panel from 768 px that pushes its neighbour aside while `open`, and below that a sheet over the holder's
  foot at `peek`, `half` or `full`. It takes room as a flex item, so the host puts it in a flex row beside its main
  area, positioned for the sheet. The sheet's handle is a focusable separator whose value is the height, read by its
  name in `heightNames`: Up and Down, Home and End, Enter and Space move it, a drag settles at the nearest height and
  a tap steps up. Escape in a panel asks to close it and gives focus back to what opened it; Escape in a sheet that is
  up brings it to its peek. `form` is emitted at mount and at each breakpoint crossed. Three new tokens set its sizes:
  `--aether-side-pane-width` (340px), `--aether-side-pane-peek` (56px) and `--aether-side-pane-layer` (2). `paneForm`, `heightForKey` and `nearestHeight` are in
  `controls/core`.

- Player `phase: 'estimate'` comes before the compute: a card with `computeLabel` as its title, `estimate` under it in
  the caller's words ("about 6 min"), and Cancel and Start. Start emits `start`; Cancel emits `stop` and is drawn when
  `stoppable`. The card keeps the bar's ground and edge, takes `--aether-radius-surface` and the page's face, and fills
  its holder as the bar does.
- Player `stepped` walks a result in whole steps, such as load steps: `current` is the step shown, from 1 to `duration`.
  Previous and Next sit around play and are disabled at their ends, the seek line moves one step at a time, replay goes
  back to step 1, and the count reads `countLabel(n, total)`, `3 of 10` by default. A press that disables its own
  button puts the focus on the seek line. `PlayerLabels` gains `previous`, `next`, `start` and `cancel`, and the
  `previous` and `next` slots take a host's icons.
- ProgressOverlay `timeLeft` sets how long the work has left, in the caller's words, beside the bar on one line. The
  words are hidden from a screen reader and said in the bar's `aria-valuetext` ("40%, about 2 min left"), so the live
  card does not announce every change. The bar now sits in `.aether-progress-overlay__meter`, which takes its top margin.

### Changed

- A bare Badge's words take `--aether-badge-bare-share` of their tone and the rest in ink. Its default, 80%, keeps a light
  theme's words as they are; a theme whose tones all clear 4.5:1 on its surface and panel at full strength sets 100%, as
  the gallery's dark theme does, and its words are the tone itself.

## 0.36.0 (2026-12-14)

### Added

- `resultText(value, largest)` in `controls/core` formats a computed result for the screen: three significant figures
  (19.35 prints 19.4); 0 for a value under 10⁻⁹ of `largest`, the largest size among the values of the same quantity
  (1.388e-20 beside 46.9 prints 0); plain from 0.001 to 99 999, and outside that range a mantissa times ten to a
  superscript power, never `e` (0.00012 prints 1.2×10⁻⁴). `largestOf` reads the largest size from a list. Inputs keep
  `numberText` in `records/core`. `copyFullValues`, called from a copy event, puts the full value of each `<data value>`
  in the selection on the clipboard, so a copied result keeps its precision; FigureLine draws each value so. The
  gallery's FigureLine page shows them.
- LinePlot `values` prints each line's value at its two ends and at its peak, beside a dot, in the result figures.
  `variant: 'diagram'` draws a compact member diagram with no axes: the label and unit above a box, the zero line across
  its middle, and each side tinted by its sign (`--aether-plot-positive`, `--aether-plot-negative`). With `values` it
  prints the peak alone, in the strong weight beside a larger dot (`--aether-plot-peak`). `printedPlaces`, `peakPlace`,
  `evenRange`, `areaPath` and `peakTextPlace` in `viz/core` place them.
- `.aether-button-group` draws a row of Buttons as one joined strip. `aether-button-group--tool` sets it at
  `--aether-button-height-tool` with its icons at `--aether-icon-size-tool`, and `aether-button-group--float` gives it
  `--aether-shadow-float`. A joined RadioGroup takes `size: 'tool'` and `float` to stand beside it.
- The corner tokens `--aether-radius-small` and `--aether-radius-pill`, and the icon sizes `--aether-icon-size` and
  `--aether-icon-size-tool`.
- Tooltip `label`: the slot is a plain label with an info mark 6px after it, which the keyboard reaches as it reaches a
  term, with no underline. A long press opens a tooltip on touch, and the click it would give is held back.
- A Chip option's `controls` and `expanded`: an option that opens a panel carries `aria-controls`, and `aria-expanded` in
  place of `aria-pressed`.
- Toast `action` and its `#icon` slot: an action such as Undo after the message, drawn as a quiet filled button in the
  ink. A press emits `action` and clears the toast.
- Badge `live`, a leading dot that pulses for a state running now and stands still under reduced motion, and `bare`, the
  words and the dot with no ground and no edge.
- Button `summary`: a grey line after the label, for a row in a list of records, with the label drawn as the record's id.

### Changed

- `--aether-radius-surface` is 12px, and a Dialog rounds its corner at it, as cards, callouts, a disclosure and a drop
  zone do.
- A pill Chip stands at `--aether-chip-height`, 24px, and one that is on keeps its words in the ink.
- RecordTable sets its head in 11px muted type at weight 600, 36px high, and each row 38px high. The word Select heads the
  tick column beside the head tick, whose accessible name stays "Tick every row", and the column is wider to hold it. The Id
  column, fixed while the others scroll sideways, draws its edge as a line and a shade. The gallery's RecordTable example
  shows more columns and scrolls sideways.

### Fixed

- A RadioGroup tile whose title holds a word wider than the room beside the mark breaks that word inside the tile. It ran
  on under the mark in a wide face such as DejaVu Sans, the sans-serif of many Linux machines.

## 0.35.0 (2026-12-11)

### Added

- RadioGroup's `variant: 'tiles'` draws each option as a card: its label as a title in the display face, an option's
  new `line` under it, and a round mark in the top end corner, filled with a tick on the chosen tile. The chosen tile
  takes the selection colour, as the separate look does. The tiles stand in equal columns, one per option unless
  `columns` sets their count. Roles, keys and the single tab stop are the group's own. A tile's accessible name is its
  title and its line, with a space between them in its text.
- Button's `size: 'small'` draws it at `--aether-button-height-small` (22 px) with tighter padding, an icon alone a square of
  that height: the actions at the foot of a dense pane. Every tone, `on` and `count` take it; the touch tap area stays 44 px.
- Button's `variant: 'quiet'` draws it without its border, background and shadow, with a wash of the ink on hover and the
  on look's wash when `on`: a close button in a panel's head, and with `block` a frameless row in a list. A tone keeps its
  ink and the focus ring is drawn as on any Button; a primary button keeps its fill.
- A Button given `href` renders an `<a>` in the same look, every option included: read as a link, followed by Enter, the
  caller's `target` and `rel` reaching it. A disabled one has no `href`, is `aria-disabled` and is not in the tab order.
  With `variant: 'quiet'` and `block` these make a list of links in a `<nav>`: the current page's link is `on`, and the
  caller's `aria-current="page"` reaches its `<a>`. The gallery's Button page shows one.
- A RadioGroup option's `tone` (`info`, `success`, `warning` or `danger`) draws the option in that tone when it is chosen,
  where it took the selection colour: its edge, wash and mark in the separate and tiles looks, its tone's wash in the
  joined strip, its dot in the dots look. A toned option of the separate look keeps its words in the ink, as the warm tone
  on its wash measures under 4.5:1. Roles and keys are the group's own.
- TextField's `suffix` draws a unit or an extension inside the box after the text, in NumberField's construction and suffix
  look: the box is a wrapper, `id`, `aria-*`, the form-control attributes and listeners reach the input, a class, a style
  and data-* stay on the box. A TextField with `aria-invalid` draws its edge in `--aether-tone-danger`, focused too, with
  or without a suffix and multiline.
- FileDrop (`controls/file-drop`) is a file chooser in a zone that takes dropped files. A real `<input type="file">` stays
  the control: Tab reaches it, Enter and Space open the chooser, `label` names it, `accept` and `multiple` reach it; a label
  in the button look opens it by pointer, and `open()` opens it from elsewhere. A drop emits the same `choose` as a choice,
  the first file only unless `multiple`, and the zone takes the selection colour while files are held over it. A polite
  live region reads the names given.
- A Menu item given `href` renders an `<a role="menuitem">` with the caller's `target` and `rel`: the arrows and typing
  reach it as any item, Enter follows it and fires `select`, Space is held so the page does not scroll. A disabled one has
  no `href` and is `aria-disabled`. An item's `line` draws a second line under its label in Listbox's second-line look,
  read as the item's description while its name stays its label.
- Tooltip's `term` draws its slot as a term in running text: an inline span that wraps with its sentence, a tab stop with
  no role, described by the tip, with a dotted underline in `--aether-ink-soft` and the kit's focus ring. The tip shows on
  hover, keyboard focus and a tap, and hides on Escape with focus staying and when focus leaves. Attributes go to the term.
- Tabs (`controls/tabs`) is a strip of tabs over one panel. Each tab is a `role="tab"` button and the strip is one tab
  stop, on the chosen tab; the arrows choose as they move and wrap, skipping a disabled tab, and Home and End reach the
  ends. The chosen tab is `aria-selected` and underlined in `--aether-cool`. A tab's `count` is drawn after its label and
  read after it. The panel is the default slot, given the chosen tab's id and labelled by that tab; `#end` draws after the
  tabs, outside the tablist; `fill` shares the strip's width between the tabs. A tab is the touch floor tall on touch.
- A Chip option's `tone` (`info`, `success`, `warning` or `danger`) draws it on in that tone: its edge, and its tone's
  wash, the words staying in the ink; a row takes the wash where the others take the panel grey. A disabled chip with a
  `hint` keeps its tab stop and is `aria-disabled`, so the hint opens on keyboard focus; a press on it does nothing.
  Chip's `command` makes its chips commands: no `aria-pressed` and no on look, and a press emits `toggle` with the
  chip's value. `modelValue` is optional, for command chips.
- Dialog's `placement: 'top-end'` stands it in the window's top end corner, `--aether-dialog-corner-top` (56 px) below
  the top and the gutter from the end, as tall as its content: a small sheet such as a list of keyboard shortcuts. It is
  modal as a centred one is.
- CopyButton's `labelShown` draws its label beside the icon, for a copy action in a row of labelled actions; the words
  say the outcome in their place, and there is no tooltip repeating them.

- Disclosure's `variant: 'quiet'` draws no card, border or fill: the toggle is a line of small words in the faint ink,
  as wide as its words, and the region opens under it in the text's flow, for a short explanation under a paragraph.
- Disclosure's `native` draws a `<details>` and its `<summary>`, which a page saved as HTML, or drawn before its script
  runs, still opens. With script the summary asks the caller, as the button does, and a toggle the browser makes itself
  (find in page) asks too. `#aside` is not drawn there: a summary can hold no control, and what follows it is hidden
  while it is shut.
- RadioGroup's `variant: 'bars'` draws the dots as bars sharing the row's width, with the dots' roles, names and keys:
  unseen in the faint ink at 70%, which keeps 3:1 on the light and timber surfaces, the chosen bar 6px tall in the
  selection colour where the rest are 4px. An option's `seen` marks its dot or bar as a step visited, in the cool ink;
  a seen bar keeps 3:1 on the light and timber surfaces too. The chosen option keeps its look.
- StepControl takes `seen` (the ids of the steps seen), `nextPrimary` (Next in the primary tone), `dots: 'bars'` and
  `layout: 'apart'`: the dots and the count on top, the default slot under them, and Back and Next at the foot's two
  ends, the keys reaching them in that order. It passes the seen marks and the bars to RadioGroup and draws nothing of
  its own.
- Player takes `labels`, the accessible names of its controls in the caller's words; `captions` with `update:captions`
  (`v-model:captions`), which draws a captions toggle, pressed while on, only when bound; `speedMode: 'none'`, which
  draws no speed control; `marks`, the starts of a timeline's parts, which take the seek line's arrows from one part to
  the next and Home and End to the ends, back going to the start of the part under way once `markGrace` (default 1) into
  it; and `valueText`, the seek line's `aria-valuetext`. The core's `stepToMark` holds the arrows' rule. A Player given
  none of these draws as before.
- MovablePoint (`controls/movable-point`) is a point in the caller's own SVG drawing, drawn as a `<g>` at `x`, `y` in the
  drawing's user units, which the caller owns. A drag or an arrow key proposes a place, the caller's `constrain(x, y,
  from)` shapes it, and `move` carries it. The arrows move it by `step`, with Shift by `shiftStep` when given, and up is up
  on screen in a flipped drawing too. A drag keeps its grab offset and reads the drawing's screen matrix once. It is one
  tab stop, a `role="button"` named by `label` with `roledescription` (default "movable point"); the focus ring is drawn
  in the cool ink. `MovablePointProps` is exported from `controls/core`.

### Fixed

- A Dialog dims the page behind it in the theme's `--aether-scrim`, the tint a theme sets for the ground behind a
  floating panel, where its `::backdrop` was one literal in every theme and left a dark page barely dimmed. The literal
  stays as the fallback for an engine whose `::backdrop` inherits nothing.
- A Dialog closed by Escape, or closed by its parent, asks the parent once: `update:open` was emitted by `cancel` and
  again by the `close` that followed.
- A Slider sends a caller's `id` and `aria-*` attributes to its range, where they landed on its wrapper and left the
  range unnamed; a class, a style and listeners stay on the wrapper. `inputId` and the slider's own `aria-valuetext` win
  over a caller's. A Slider with a `box` and no label pointing at its range names the box by the caller's `aria-label`.
- A Button with a `count` has a space between the count and its label in its text, which read "3warnings" and now reads
  "3 warnings". The button draws as before, the two the row's gap apart; its accessible name is unchanged.
- Select's open list that does not fit to the right of its field but fits whole to its left grows leftward from the field,
  whatever side of the middle the field is on, where a field left of the middle had its list capped on the right and its
  longest row cut. A list that fits neither side whole is capped leftward from a field whose left edge is no more than
  16 px short of the middle, where that began at the middle itself. In a browser that draws the list with
  `appearance: base-select`.

## 0.34.0 (2026-12-07)

Fixes to Menu, Listbox, DateField and Select. A caller changes nothing; a test that collects a page's buttons finds
one more in each Select.

### Fixed

- Menu's items, Listbox's rows and DateField's month and days draw at the fields' text size, `--aether-field-font-size`
  (13.5 px with a mouse, 16 px under a coarse pointer), where they were fixed at 13, 13.5, 13 and 12.5 px; a Listbox row's
  second line sits 1.5 px under it, where it was a fixed 12 px. Group headings, DateField's weekday heads and its month
  arrows keep their own sizes. On touch a Menu item is now 33 px tall, where it was 29 px.
- Select's open list, longer than the room on either side of its field, opens against the field: from its left edge to
  the viewport's right less a 16 px gutter, or from its right edge leftward when the field is right of the middle, where
  the browser moved it back inside the viewport flush with the edge. A list opened above its field keeps 4 px from it,
  where it touched it. In a browser that draws the list with `appearance: base-select`.
- Select's open list keeps its 16 px gutter on a page with a vertical scrollbar, where its `calc(100vw - 32px)` limit
  counted the scrollbar and let the list end 2 px from it. A list that fits beside its field but would end inside the
  gutter grows leftward from the field instead.
- Select's closed field draws a chosen option longer than the field on one line ending in an ellipsis, where it wrapped
  and the field grew taller than the fields beside it. In a browser that draws the field with `appearance: base-select`,
  through a `<button class="aether-select__button">` holding `<selectedcontent>`. The select keeps the focus, the keys
  and the role; the button is out of the accessibility tree and is disabled with the select. A test that collects a
  page's buttons now finds one in each Select.
- A flat Select option's subtitle is in the option's text, as a grouped option's is, where it was the option's `label`
  attribute. What the list and the closed field draw is unchanged; the option's `text` now reads `label: subtitle`.

## 0.33.0 (2026-12-07)

One fix to Select, in a browser that draws its list with `appearance: base-select`. A caller changes nothing.

### Fixed

- Select draws its open list at its field's size. An option takes the field's text size and height
  (`--aether-field-font-size` and `--aether-field-height`, so 16 px and the touch floor under a coarse pointer), where it was
  a fixed 13.5 px; the options of a group draw as written, where they took the group label's capitals and spacing; and the
  panel is at least as wide as its field and grows to its longest option up to the viewport less a 16 px gutter each side,
  where it took its longest option's width with no limit; a row longer than that ends in an ellipsis.
  For a list under a field drawn smaller than the kit's, such as a form at a host's control size, and a grouped list in a
  narrow dialog.

## 0.32.0 (2026-12-06)

New parts and options for controls the apps still drew themselves, and eight fixes. A caller that passes none of the new
options sees only the fixes: Button's trailing slot at full ink, the attributes a caller gives NumberField and SearchField
reaching their inputs, a Tooltip with no room beside its anchor going below it, RadioGroup's separate buttons taking the
dense touch floor, a host's warning and danger tones reaching Button and Badge, and PropertyEditor's error line in the danger
tone.

### Added

- **Scrim** (`controls/scrim`): a dimmed layer behind a floating panel, a button named by `label` that emits `close` when
  pressed. It traps no focus; the caller places it with `--aether-scrim-inset` and `--aether-scrim-layer` and handles
  Escape. Its tint is the new `--aether-scrim` token. For a results panel that floats over the page on a narrow screen.
- **Chip** options take `hint`, words shown in the kit's Tooltip on a resting pointer or keyboard focus, and the group takes
  `hintPlacement`. For rows of chips whose short labels need a line of explanation, such as the kinds of a finding.
- **RadioGroup** options take `hint` and the group `hintPlacement`, and the separate look takes `columns`, a grid of equal
  columns in the options' order. For a picker whose options have places, such as a section's nine cardinal points.
- **Listbox** (`controls/listbox`): one choice out of a long list that stays open, its rows Select's `options` and `groups`
  under sticky headings of one line, `rows` tall before it scrolls. The arrows, Home, End and typed letters move the focus
  without choosing, and a row the keys move to is scrolled clear of the heading above it; Enter, Space or a click chooses,
  and the chosen row is ticked. The filter is the caller's, and `focus()` takes the focus into the list. Its props are
  `ListboxProps` in `controls/core`. For a filtered catalogue of hundreds of sections in families.
- **LinePlot** takes `playhead`, a place along one series counted in points, as a v-model (`v-model:playhead`), and
  `playheadSeries`. A click or a mouse drag puts it on the nearest point of its series, a finger by a tap or a scrub along
  the line, and the arrow keys, Home and End step it; each emits `update:playhead`. With a playhead the plot is a
  `role="slider"` whose value text is where the playhead stands, in the axes' words. For a load path whose playhead the
  page's path bar also plays. `viz/core/plot` adds `playheadPoint` and `playheadStep`.

### Changed

- RadioGroup's joined strip finds its last segment whether or not a hint's Tooltip holds it, so a hinted last segment draws no
  separator after it.

### Fixed

- NumberField puts `inputmode`, `enterkeyhint`, `name` and `autocomplete` on its input. `inputmode` fell on the wrapper,
  where a phone does not read it, so `inputmode="decimal"` showed the full keyboard.
- SearchField puts `id`, every `aria-*`, `inputmode`, `enterkeyhint`, `name` and `autocomplete` on its input, as NumberField
  does, and the rest on its wrapper. All of them fell on the wrapper, where a `<label for>` cannot point and a phone does not
  read `inputmode`. A caller's `aria-label` replaces the placeholder as the input's name.
- Tooltip tries the crossing axis after its two flips, so a tip with no room on either side of its anchor goes below it,
  then above. A tip beside a full-width row on a narrow screen was pushed back over the anchor it explains.
- RadioGroup's separate buttons are at least `--aether-touch-dense` tall under a coarse pointer, as the joined strip and
  Chip are. They kept their mouse height under a finger.
- Button's and Badge's warning tones are drawn in `--aether-tone-warning`, and `--aether-tone-warning-wash` is mixed from it.
  They read `--aether-warm`, the primary action's colour, so a host that set the warning tone apart from its warm still drew
  its warnings in its warm. The default is unchanged: `--aether-tone-warning` is `var(--aether-warm)`.
- Button's and Badge's danger looks are drawn in `--aether-tone-danger`, and Button's hover in `--aether-tone-danger-wash`.
  They read `--aether-rose` and `--aether-rose-wash`, so a host that set the danger tone apart from its rose still drew them
  in its rose, where Callout, CopyButton and RecordTable drew the tone. The default is unchanged: the tone is the rose.
- PropertyEditor's error line is drawn in `--aether-tone-danger`. It was drawn in `--aether-warm`, the primary action's
  colour. This changes the default look on purpose: the line turns from the warm to the rose, at 5.99:1 on the kit's light
  ground where the warm measured 4.79:1, and 4.79:1 on its panel where the warm measured 3.83:1.
- Button's `#trailing` slot draws in the button's own ink. It was drawn at three quarters of it, which put a word in the
  slot under the 4.5:1 text needs: 4.11:1 on the kit's light ground, now 7.78:1, and 6.58:1 on the gallery's dark theme,
  now 10.70:1.

## 0.31.0 (2026-12-06)

Four parts take plainer names, and Seg is merged into RadioGroup. Every import of the renamed parts and of Seg changes; no old
name is kept as an alias. Tree is removed, and so are the options and events no consumer passed: each is under Removed, with
what a caller does instead.

### Names

- **Tool** (`controls/tool`) is **Button** (`controls/button`), **Transport** (`controls/transport`) is **Player**
  (`controls/player`, its core `controls/core/transport.ts` is `controls/core/player.ts`), **Overlay** (`controls/overlay`) is
  **ProgressOverlay** (`controls/progress-overlay`), **Graph2D** (`viz/graph`) is **NetworkGraph** (`viz/network-graph`).
  Types follow: `ToolProps` is `ButtonProps`.
- Button's `hot` is `tone="primary"`, drawn as the class `aether-button--primary` where `hot` was a bare class.
- Classes and custom properties move with their part: `.aether-tool*` is `.aether-button*`; `.aether-transport*` and
  `--aether-transport-*` are `.aether-player*` and `--aether-player-*`; `.aether-overlay*`, `--aether-overlay-*` and its keyframes
  are `.aether-progress-overlay*` and `--aether-progress-overlay-*`; `.aether-graph*` and `--aether-graph-label-scale` are
  `.aether-network-graph*` and `--aether-network-graph-label-scale`.
- `ButtonProps` now lists every prop Button takes; it named three, so state typed against it could not pass the rest.

### Seg is RadioGroup

- `controls/seg`, `SegOption` and `SegProps` are gone. A Seg is a `RadioGroup` with `variant="joined"`, which draws Seg's strip
  as `.aether-radiogroup--joined` where Seg drew `.aether-seg`; a disabled option dims to the kit's one disabled opacity, where Seg's was a little fainter.
  `RadioOption` replaces `SegOption`.
- RadioGroup's `modelValue` may be `null`, as Seg's was: nothing is drawn or announced as chosen.
- The group is `role="radiogroup"` with `role="radio"` options, where Seg was a `tablist` of `tab`s; its tabs named no panel. It
  is one tab stop with arrow keys, Home and End, which Seg did not have.
- Seg's `variant="pill"` is removed, with the class `.aether-seg--pill`. A pill Seg moves to `variant="joined"` and draws as
  the strip.
- RadioGroup's own look is `variant="separate"`, the default, unchanged.
- `variant="dots"` draws a dot per option: a ring when off, filled when chosen. Each option's label is its dot's accessible
  name; no tooltip is added. The dot's box is 24px with a mouse and the dense touch floor under a coarse pointer.
- `wrap` (default true) says whether an arrow past the last option goes to the first. With `wrap` false an arrow at an end
  is used and moves nothing.

### One number commit

- NumberField gives the number typed on Enter or on leaving the box, once, and only when it differs from the number held; it
  gave each complete number as it was typed. `commit="typing"` keeps that, for a parent that acts on the number before the box
  is left: a button the number enables, a result drawn while it is typed. PropertyEditor passes it, so its fields are unchanged.
- Escape in a NumberField that holds anything but the held number puts that number back and uses the key; with nothing typed the
  key goes on to what holds the field.
- NumberField's `id` and `aria-*` attributes reach its input; they named the wrapper, so a `<label for>` and an `aria-label`
  left the input unnamed. A class, a style and `data-*` stay on the wrapper.
- The commit rule is one core, `numberCommit` (with `readNumber` and `holdsTyped`) in `controls/core`, which NumberField and
  RecordField's number field both use.

### Button

- `type="submit"` makes a Button its form's default, so Enter in a field of the form presses it.
- `on` draws a Button on (an accent edge and wash) where what it opens is on. It is a look; an opener announces its panel with
  the `aria-expanded` and `aria-controls` its caller puts on it, which reach the button.
- The default slot draws rich content in the label's place (a name, a colour ramp, a value); `label` stays the accessible name.
- `block` draws a bar the full width it is given, with a trailing slot at its end.
- One `tone` prop, `'primary' | 'warning' | 'danger'`, replaces Tool's booleans `hot` and `danger`. An app moves
  `<Tool hot>` to `<Button tone="primary">` and `<Tool danger>` to `<Button tone="danger">`; a bound boolean moves to a
  bound tone, as `:tone="stop ? 'danger' : undefined"`. Where both booleans were passed, danger won: pass `tone="danger"`.
- `tone="warning"` is new: the warm edge and ink, as danger is the rose. On its hover wash, and drawn `on`, a warning Button's
  words are ink; a danger Button drawn `on` keeps its rose edge.
- Each tone draws as its class, `aether-button--primary`, `--warning` or `--danger`; danger was a bare `danger` that an app's
  own `.danger` rule could catch.
- `count` draws a number before the label in strong figures of one width, grouped in the reader's locale; a zero is drawn. The
  accessible name is the count and the label, as "3 warnings". A chip that selects what it counts is a Button with a count and
  the tone of what it counts; the chip that opens the list under the row is a Button with `on` and the caller's
  `aria-expanded`.

### Player

- Player draws its padding and border inside the width it is given (`box-sizing: border-box`). In a host whose boxes are
  content-box it ran 22px past its holder; an app rule that set `box-sizing` on `.aether-player` for this can go.

### One button height

- The new token `--aether-button-height` (29px) is the least height of every Button, labelled, icon-only or with a count, so a
  row of them lines up; an icon-only Button is a 29px square, where it drew 26.5px. A Button's line height is 1.2 of the kit's
  font size, so the font around it does not move it: a labelled one drew 28px inside a serif or a monospace page. A larger font
  or two lines still grow it.
- The new token `--aether-button-height-small` (22px) is the one smaller size, for a button in a line of text or a heading.
  CopyButton draws at it, as before.
- Menu's trigger takes the same token and line height: it drew 27px beside a Button's 29px, and 37px or 24.5px in other
  fonts. A joined RadioGroup's strip, border included, draws at the token too, where it drew 28 or 29px by font; its segments
  keep their 32px floor under a coarse pointer.
- Under a coarse pointer Menu's trigger has a 44px tap area, as a Button has: a `::before` past its box, so it still draws
  29px. Where a wrapped toolbar puts another button less than 15px below it, the later one in the page takes a tap in the
  strip they share.

### Disclosure's head

- The `#head` slot draws the head in place of the label and meta: a name, a colour ramp and a value, for example. It stays one
  button with the chevron first, and `label` is its accessible name. A control still goes in `#aside`.
- The toggle's least height is `--aether-button-height-small`, so a one-line head grows from 37px to 42px; a head with a meta
  line is unchanged.
- Held down, the whole head takes the pressed look, edge to edge, where the toggle took it alone. A button or link in the
  aside takes its own and leaves the head.

### RecordTable and Gallery

- RecordTable's body cells sit on the middle of their row, where they sat at its top. A refusal's words stand beside the
  refused box, up to 22em wide, where they stood under it: the column grows to hold them and a narrow table scrolls.
- RecordTable's id, held down, takes a rounded tint with 2px of room above and below and 4px at the sides, which a negative
  margin takes back, so neither the letters nor the row move.
- Gallery's foot icon stands 0.2em down, on the middle of the foot's first line at any font size.

### Escape in a field inside a popover

- `useDismiss` and `bindDismiss` let what a popover holds read an Escape pressed inside it first. A NumberField or a
  RecordField that uses the key to put back a value typed and not given now keeps the popover open, and the next Escape
  closes it; the popover closed on the first. The page under the popover still sees the key used. With `{ first: false }`,
  an Escape from inside that something has used keeps the popover open.
- A Dialog holding such a field already behaved so, through the browser's own Escape: measured in Chrome.

### Focus without CSS.escape

- Menu, when it opens, and RadioGroup, on an arrow key, find the item to focus by comparing ids instead of through a selector
  escaped by `CSS.escape`. A test environment without `CSS.escape` threw on that focus move; a consumer's test setup that defines
  it only for the kit can go.

### RecordTable's ticks

- The ticks of a RecordTable's first column are Checkboxes, where they were Switches. The head's tick is drawn partly on
  while some of the rows shown are ticked, and a press on it then ticks them all. A tick is a `role="checkbox"` button with
  `aria-checked`: a test that set one with `setValue` presses it. The column is narrower, 44px where it was 56px.
- Switch and Checkbox say which is for what: a switch is one setting that acts at once; a checkbox ticks items in a list, or
  a choice that waits for an Apply.
- RecordTable is never wider than its holder (`max-width: 100%`). In a holder that sets its items at their own width, such
  as a column with `align-items: flex-start`, it took its rows' whole width, so the holder scrolled and the fixed tick and id
  columns scrolled away with it; its rows now scroll inside it.

### Field height

- Every one-line field draws 32px tall with a mouse: TextField, Select, NumberField, DateField, SearchField, and the boxes
  RecordField and RecordTable draw with them. They were 31 to 38px, and RecordField's were 44px. The height is the new token
  `--aether-field-height`, read as each box's `min-height`, so a field with its label inside, or with larger text, still grows.
- Under a coarse pointer the token is `--aether-touch`, so every one-line field is 44px there. A standalone TextField, Select,
  NumberField or DateField kept its mouse height on touch; a NumberField or DateField in a PropertyEditor drew 56 to 60px.
- RecordField's buttons, and a flag row beside a field, follow the token too: 32px with a mouse, 44px on touch.
- Select sets the chosen option's words on the middle of its box.
- Under a coarse pointer the text in every one of those fields is 16px, from the token `--aether-field-font-size` (13.5px with
  a mouse). A Select, and a NumberField or DateField outside a PropertyEditor, kept 13.5px on touch, which made iOS zoom the
  page when one took focus.
- The fields' boxes share one corner, the new token `--aether-field-radius` (7px, as they had). RecordField's box had square
  corners and now has that corner; its border on focus is `--aether-ink-soft`, as the other fields' are, where it was
  `--aether-ink`.

### Press

- `ui-kit.css` sets `-webkit-tap-highlight-color: transparent` on `:root`, so a touch browser no longer paints its own tap
  colour (Chrome's semi-transparent blue rectangle) over what a finger touches. Everything on the page inherits it, an app's own
  links and buttons too: an app that wants them to answer a finger gives them a pressed look of its own, and may use the new
  token `--aether-press` for it.
- Every part a finger can press takes one look while it is held down: `--aether-press` (its own text colour at 16%) painted over
  its background as a `background-image`. Nothing changes size or place, and a disabled part takes none. It reaches every
  Button, Chip, RadioGroup option, Switch, Menu trigger and row, Disclosure, Player button, CopyButton, ChatRefChip, Dialog's
  close, SearchField's clear, DateField's calendar button, Gallery's card and RecordTable's open link.
- Checkbox keeps its own pressed look. Slider, Player's scrub bar, Gantt's bars and NetworkGraph's nodes answer by moving under
  the finger; the fields and Select show focus or open.
- Switch and SearchField's clear button now set `color` to `--aether-surface`, the colour of the knob and of the cross they
  draw, which the pressed tint is drawn in.
- The same parts, and Checkbox, take `user-select: none` and `-webkit-touch-callout: none`, so a long press on one neither
  selects its words nor opens the browser's callout. Fields, tables, chat messages and running text stay selectable, and so does
  RecordTable's id that opens a record, which names the record too and can be selected to copy.

### Hover

- Every hover look the kit draws is inside `@media (hover: hover)`. A touch browser keeps `:hover` on the last thing a finger
  lifted from, so a tapped Button kept its hover fill and a Chip its hover colours until the next touch elsewhere. With a mouse
  nothing changes.
- Gallery's card lifts for the keyboard when a part inside it has `:focus-visible`, where it lifted for any focus inside it: a
  tap focuses the card's button, so on a touch screen the card stayed lifted.
- NumberField's arrows show while the box is under the mouse or holds the caret, as before; none are drawn on touch.

### NumberField's arrows

- NumberField hides the browser's up and down arrows and draws its own pair in the theme's ink, shown while the box is under
  the mouse or holds the caret, as the browser's were. The browser's pair takes its colours from the page's `color-scheme`, so
  on a dark theme in an app that declares none it was a white box.
- A press steps the number by `step`, between `min` and `max`, and holding the mouse down steps again after 400 ms and then
  every 60 ms. The input fires `input` and `change` as before; the arrow keys are unchanged; a disabled field shows no arrows.
  No arrows are drawn under a coarse pointer, where the browser drew none.
- `values` gives NumberField the set of numbers it takes, in place of `min`, `max` and `step`. The set is read as its finite
  members in ascending order, each once, so it may arrive unsorted and need not be evenly spaced; an empty set is no set. The
  kit's arrows and the arrow keys go to the neighbouring member of the number in the box, and stop at the ends. A number
  typed takes the nearest member when it is given, on Enter or on leaving the box; between two at the same distance, the
  larger. An emptied box and text that is no number are as without a set. With `commit="typing"`, a number typed is given at
  once only when it is a member. The input's `min` and `max` are the set's ends and its `step` is `any`.
- `valueSet`, `nearestIndex` and `neighbour` in `controls/core` are that rule, for a caller showing the same set elsewhere.

### Slider over a set, with a box

- `values` gives Slider a set it moves through, read by the same rule as NumberField's. The range runs over the set's indices,
  so each member is one step of the thumb whatever the gap to the next; a held value that is not a member puts the thumb on
  the nearest. `aria-valuetext` always carries the member, through `format` and with the suffix, since the range's own
  number is an index. Ticks sit at their values, read between the two members they fall between.
- `box` draws a kit NumberField where the read-out is, sharing `values` (or `min`, `max` and `step`) and the suffix. An
  emptied box asks for nothing. The box is named by the labels that name the range; a label with no id is given one.
- `inputId` puts an id on the range input, so a `<label for>` names it; Slider's attributes otherwise stay on its wrapper.
- With none of the three, a Slider draws as before: measured pixel for pixel on the gallery's example.

### Mathematics in a Card

- A `math` element (MathML, drawn by the browser) inside a Card keeps a fraction's top and bottom at the text's size, where
  math inside a line would draw them at about 0.7 of it, and a formula wider than the card scrolls inside its own box. The
  math font is the browser's and can look smaller than the text at the same size; the kit does not know the text's font,
  so it leaves that to the host.

### New parts

- **StepControl** (`controls/step-control`): steps in order, one at a time. Back, a dot per step, the count and Next, built on
  RadioGroup's dots and on Button. Back is disabled on the first step and Next on the last; a press that disables its own
  button puts the focus on the chosen dot. `countLabel` words the count, "n of N" by default, and it is announced as it
  changes. `ariaLabel` names the dots and is required, as the buttons' words are, so the group is never nameless. It
  takes no key outside its own focus. In a narrow holder the dots wrap onto further lines. Its types are
  `StepItem` and `StepControlProps` in `controls/core`.
- **FigureLine** (`controls/figure-line`): a line of words with values in it. `template` names each value in braces where it
  goes ("Peak {t} °C after {s} s") and `values` holds them by name, as a number drawn by `format` or as `{ value, text }`.
  Each value is a `<data>` element with its number in `value`, in figures of one width. A name with no value shows `pending`,
  an ellipsis by default; a value the template does not name draws nothing. It is one inline element and sets no colour.
  Its types are `FigureValue` and `FigureLineProps` in `controls/core`.
- **`viz/core/plot`**: the arithmetic of a line plot, with no framework. `axisOf` gives an axis that holds its data and 0,
  its ends on ticks a whole number of a clean step from 0 (`niceStep`: 1, 2 or 5 times a power of ten), so it keeps still
  while points arrive; `zero: false` holds the data alone, and `range` fixes both ends. `tickText` prints a tick by a
  `format` or as the number; `drawable` says whether a point can be drawn; `linePath` is the SVG line through a series,
  broken at a point that is not a number; `nearestPoint` is the point nearest a place in pixels; `scaleOf` places a value
  in pixels. Its types are `PlotPoint`, `PlotAxis` and `PlotAxisOptions`.
- **LinePlot** (`viz/line-plot`): lines of points against two axes. `series` holds each line's points in order, its
  `style` (`solid`, `faint` or `dashed`) and an optional `color`; a series without one takes the next of `SERIES_COLORS`,
  four theme tokens. `x` and `y` name the axes and may fix their `range` or let go of 0 with `zero: false`. `marks` are
  dots with labels and `references` lines across. The mouse reads the nearest point in pixels and a click picks it; a finger
  scrubs when dragged across and lets a vertical swipe scroll; the arrow keys walk the points series by series, Enter or
  Space picks and Escape lets go. `read` and `pick` give `{ series, index }`, and `at` places the app's marker. The `tip`
  slot fills the box beside the point read. It fills its holder's width and redraws when that changes, its height `height`
  or the width over `aspect`; it animates nothing. A screen reader gets its name and a table of every point. `lineStroke`
  in `viz/core/plot` is the stroke of each style. Its types are `LineSeries`, `LineStyle`, `PlotAxisSpec`, `PlotMark`,
  `PlotReference`, `PlotPlace` and `LinePlotProps`.

### Legend rows

- `rows` gives Legend line samples with their labels, `{ label, color, style }` with LinePlot's style words (`solid`,
  `faint`, `dashed`), running across and wrapping. Each sample is drawn by `lineStroke` in `viz/core/plot`, which draws
  LinePlot's lines, so a style cannot look different in the two. `stops` may be left out when `rows` are given, and then
  no ramp is drawn; with both, the rows sit under the ramp. `state` is read only without rows. A legend without `rows` is
  drawn as before. The type is `LegendRow` in `viz/core/plot`.
- `lineStroke` gives every style a round cap, which LinePlot set in its stylesheet before.

### Removed

- **Tree** (`controls/tree`) is removed, with the parts of its core no other part used: `visibleRows`, `treeKey`,
  `ancestorIds`, `isExpandable`, `TreeNode`, `TreeRow` and `TreeKeyResult` leave `controls/core`. An app that draws a tree
  keeps its own. `typeahead` stays in `controls/core`, beside Menu's keyboard model.
- **Button**: Tool's `fill` is removed from the component and from `ButtonProps`, with the class `aether-tool--fill`. Pass
  nothing; a `tone="danger"` Button is drawn as an edge and ink in rose.
- **Checkbox**: `size` is removed from the component and from `CheckboxProps`. Pass nothing; the key is 16px a side.
  `checkboxLengths` stays in `controls/core`.
- **TextField**: `maxRows` is removed. Pass nothing; an `autogrow` field grows to 8 rows and then scrolls.
- **Tooltip**: `delay` and `disabled` are removed. Pass nothing; the hover delay is 400 ms. A trigger that should show no
  tip is drawn without a Tooltip, or with an empty `text`, which opens nothing.
- **Toast**: `duration` is removed. Pass nothing; a message clears itself after 1700 ms.
- **SearchField**: `ariaLabel`, `clearLabel` and `disabled` are removed, with the class `aether-search--disabled`, and so is
  the `clear` event. The input is named by its `placeholder` and the clear button by "Clear search"; an app that acted on
  `clear` acts on its `v-model` becoming ''.
- **FilterRail**: `clearLabel` is removed. Pass nothing; the clear button reads "clear".
- **RecordField**: `summary` is removed. Pass nothing; a `summary` field shows the count of entries a list holds, None for
  no value, or the value as JSON.
- **RecordTable**: the `changed` event is removed. An app words the step of a change in its `run`, which is given the
  field and the values.
- **NetworkGraph**: `projection`, `minZoom` and `maxZoom` are removed, and so are the `nodeClick` and `dragEnd` events.
  Pass nothing; positions are drawn by their first two axes (`ortho2d`) and the scale stays between 0.25 and 6. An app
  that needs a press on a node listens to `nodeDown`. `iso3d` leaves `viz/core`: only `projection` drew with it.
- **PropertyEditor**: the `reference` and `placement` slots are removed. A field of either type shows its value as
  read-only text: a reference as its string, a placement as JSON.
- **DateField**: `disabled` is removed, with the class `aether-datefield--disabled`. Pass nothing; the field is always
  live.

## 0.30.0

NumberField keeps the text typed while that text reads as the number its parent holds.

### Controls

- **NumberField** (0bfc1a0): the box shows the text the user typed while that text, read by the commit's own grammar, gives the
  number the parent holds, and the number otherwise; the commit on Enter or on leaving the box reads it by the same rule. Under a
  `v-model` parent the box turned "-0" into "0" as the parent took -0, so "-0.5" typed key by key committed 0.5, and "1e1" became
  "10" under the caret. Typed key by key, "-0.5" commits -0.5, and "-0", "1e1" and "0.10" stay as typed. A refused, unfinished or
  replaced number draws the number the parent holds.

## 0.29.0

Opening a gesture no longer hashes the whole store, Disclosure's header draws 44px under either box-sizing reset, and the repository's
tests run through a runner with a time limit.

### Store

- **Gesture** (117e923): `store.gesture()` no longer takes the content hash of the whole store when it opens. On a store of 4,000
  entities an open took about 28 ms and now takes under 0.01 ms. A save made while a gesture is open carries the same hash as before,
  that of the state the gesture began from, and now works it out itself once per gesture: such a save costs one hash of the store.

### Controls

- **Disclosure** (619b853): the header states `box-sizing: border-box` itself. Its 44px height on a coarse pointer counts the header's
  padding only under border-box, so an app whose reset is content-box drew it 64px. It now draws 44px under either reset.

### Maintenance

- **Tests** (270d427): `npm test -- vitest <file...>` runs only the named files, through `scripts/scoped-test.mjs`, and stops at 10
  minutes of wall clock. Given no file it refuses. `npm run test:full` runs every test with no limit, and the gallery workflow runs it
  before a release is published.
- The runner counts skipped tests apart and fails a run that only skipped (b4ea3b2). It refuses a target that is not a path, and an
  option npm took as its own (54ff060). It passes its arguments on in a form a later step can check (4b6703e), records what a bounded
  full run had started (2720dd4), reads a guard's progress records in the order its runs wrote them (68da28f), and removes its scratch
  on every exit (0efc640). An unused parameter is dropped (2f8323c) and a comment is reworded (d5ccbf5).

## 0.28.0

A control that a parent refuses a change to now shows what the parent holds, a field commits on Enter or on leaving it, and four more
controls take `disabled`.

### A refused change is not left on screen

- **Switch** (50c76f1), **Select** and **Slider** (7738c84): the native control is set back to `modelValue` once the parent has
  answered, and keeps focus. Before, a parent that refused a change, or answered with the value it already held, left the control
  drawn on the value it declined. A Slider that only snapped a stored value to its step is not rewritten.
- **TextField** and **NumberField** (c64d366): the box commits on Enter or on leaving it. While the user types nothing moves under the
  caret. On Enter or blur the box is set back to `modelValue` once the parent has answered. A textarea commits on leaving only, since
  Enter is a new line there, and an Enter that confirms an IME candidate is not a commit. NumberField also draws the held number over
  an unfinished one such as `1.`.
- **RecordTable** (c64d366): the table drew the typed text as its fields' model and nothing after a commit, so a field would have put
  that text back. It now draws once when what is held is let go (commit, leave, Escape), and still draws nothing per key.
- **RadioGroup** (6e8a680): an arrow key that lands on an option the parent refuses leaves focus on the checked option. With nothing
  checked, focus goes to the option the arrow landed on.
- **Checkbox** and **RadioGroup** (50c76f1): draw from their props alone and needed no repair. Tests with a refusing parent and an
  accepting one now pin that.

### Disabled

- **DateField**, **SearchField**, **Transport**, **ChatPanel** (114806c): a new `disabled` prop. Each is dimmed by the opacity Switch
  declares, has nothing focusable in it, and sends no event. DateField closes a picker that is open when it turns disabled. Transport
  dims the bar once, and a drag already begun still ends with `scrub-end`. ChatPanel disables the compose box and the three buttons it
  draws, leaves the log readable, and leaves its `actions` slot to the caller.
- **Select** and **NumberField** (8e3931d): a disabled one is dimmed as the other disabled controls are. Before, Select set only the
  cursor and NumberField had no rule, so both looked live. In the `base-select` popup a disabled row takes Menu's disabled ink and does
  not light under the pointer.
- **TextField** (652ed21): a disabled box is dimmed like the others and keeps its ink. Before, its text was greyed to the ink of a
  placeholder, so a locked value read as an empty field.

### Touch

- **Tool**, **Disclosure**, **FilterRail**, **Transport** (c1a3ed7): on a coarse pointer the 44px tap area is a `::before` past the
  box, or the header row itself for Disclosure, so each draws as tall as it does on a mouse. Transport's scrub keeps its 44px box with a
  margin that cancels it. Inputs and selects keep their 44px floor.

### Maintenance

- A comment on Select's disabled rule says what the dimming does (de2a71c). A copy pass on the new `disabled` comments (de1d819).
