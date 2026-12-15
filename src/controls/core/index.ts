// Framework-free core for the shared control primitives (RadioGroup, Chip, Button).
// Per the packaging decision: zero Vue imports; the mechanical contract (which
// option is active, what a click emits) lives here, domain semantics stay with the caller.
//
// The `import type { ChipOption }` that used to sit here went with hasVisibleOptions; it was that
// function's parameter type and nothing else's. ChipOption is still re-exported below.

// Re-export the whole type surface. A consumer types its own state against these:
// FilterGroup[] in particular is the shape a caller must build to use FilterRail, so
// omitting it made the component unusable from outside without reaching past the
// exports map into ./types directly.
export type {
  ChipOption,
  FilterGroup,
  ChipProps,
  ButtonProps,
  FileDropProps,
  TabItem,
  TabsProps,
  DisclosureProps,
  SelectOption,
  SelectGroup,
  ListboxProps,
  SliderTick,
  RadioOption,
  RadioGroupProps,
  StepItem,
  StepControlProps,
  FigureValue,
  FigureLineProps,
} from './types'
export type { CheckboxProps } from './types'
export type { PlayerLabels } from './types'
export type { MovablePointProps } from './types'
export type { SidePaneProps } from './types'

// The side pane's forms and the sheet's heights: which form a window's width gives, and what a key or a drag on the
// handle moves the sheet to. Public so a host laying out around the pane reads the same breakpoints.
export { SHEET_HEIGHTS, COLUMN_FROM, PANEL_FROM, paneForm, heightForKey, nearestHeight, TAP_SLOP } from './sidePane'
export type { SidePaneForm, SheetHeight } from './sidePane'

// The frame an animated figure holds under reduced motion, public so a host that pauses a picture of its own can hold one the same way.
export type { AnimatedFigureProps } from './types'
export { holdFrame } from './animatedFigure'

/* Menu's keyboard model, exported so a caller building its own menu surface can reuse its rules
   for which keys wrap and which items are skipped, and which hint a disabled item draws. */
export type { MenuItem, MenuKeyResult } from './menu'
export { disabledHint, focusableItems, firstItem, lastItem, menuKey, isTypeaheadKey, typeahead } from './menu'

/* The commit rule of a number box, which NumberField and RecordField's number field share: what Enter or
   leaving the box gives, against the number held, and what Escape puts back. Public so a caller with a
   number box of its own commits by the same rule. */
export type { NumberBox, NumberCommit } from './numberCommit'
export { holdsTyped, numberCommit, readNumber } from './numberCommit'

/* The set of values NumberField and Slider move through when given `values`: sorted and deduplicated
   once, its nearest member and a value's neighbours. Public so a caller showing the same set elsewhere
   reads it by the same rule. */
export { valueSet, nearestIndex, neighbour } from './valueSet'

/* Chip supports a single active value OR a Set of them (multi-select filters), and choosing
 * between those two shapes is the only real decision in this file; this is why this is the only
 * predicate left. Chip.vue calls it; a caller reproducing Chip's active-state logic should too.
 *
 * REMOVED in 0.7.0: `isSegActive` and `hasVisibleOptions`.
 *   isSegActive was `return value === active` with zero callers: Seg.vue always inlined the
 *   comparison. It encoded nothing a caller could not write, and once Seg's modelValue widened to
 *   `V | null` its own signature could no longer express the contract it was named for.
 *   hasVisibleOptions was `options.some(o => (o.count ?? 0) > 0)`, also with zero callers, and
 *   "is a zero-count option worth showing" is a caller's policy; the `muted` flag exists precisely
 *   so a host can keep such an option visible.
 * Neither was used by any component, so their presence claimed a core-logic split that Seg did
 * not actually have. */
export function isChipActive<V extends string>(value: V, active: V | Set<V>): boolean {
  if (active instanceof Set) return active.has(value)
  return value === active
}

// The player core is the other half of controls/. Re-exported here because the scrub
// bargain in particular (beginScrub/endScrub) is a decision every playback host must make
// identically; leaving it reachable only from inside the kit meant the one consumer that
// needed it wrote its own copy, which is the duplication this package exists to end.
export { DEFAULT_SPEEDS, cycleSpeed, isAtEnd, beginScrub, endScrub } from './player'
export { stepToMark } from './player'
export type { ScrubHandle } from './player'

// The ChatPanel core: the message union, the `{{scope:path}}` reference grammar and the bare-numeral
// rule. Public because the app that fills a log in is the one that knows what a reference points at
// and which numerals it admits, and may run the same rules outside any component.
export type {
  ChatMessage,
  ChatMark,
  ChatOwnEntry,
  ChatEntry,
  ChatSegment,
  BareNumeralSpan,
  RefSourceKind,
  RefChipData,
  RefChipText,
} from './chat'
export {
  isTextMessage,
  usableMarks,
  splitReferences,
  findBareNumerals,
  describeRef,
  REF_HASH_LENGTH,
  UNRESOLVED_TEXT,
  REDUCED_TEXT,
  STREAM_FOLLOW_THRESHOLD,
  CHIP_TEXT_LIMIT,
} from './chat'

// The reference grammar: the scope list, the numeral gate and the path rules. An app that mints or
// resolves references runs these, so its gate and the panel's chips read one vocabulary.
export {
  DEFAULT_REFERENCE_SCOPES,
  DEFAULT_PATH_RULES,
  numeralGate,
  referencesIn,
  hasReservedCharacter,
  reservedCharactersOf,
  idsIn,
  slug,
  parsePath,
  formatPath,
  resolvePath,
  modelLeaves,
} from './refs'
export type {
  ReferenceScopes,
  Violation,
  ViolationKind,
  PathRules,
  PathStep,
  ParsedPath,
  Reduction,
  TupleTable,
  Leaf,
  LeafOptions,
} from './refs'

// A busy flag that shows late and stays a minimum time, and how a popover closes: the halves of
// useDeferredFlag and useDismiss (controls/composables) that need no framework.
export { deferredFlag } from './deferred'
export type { DeferredFlag, DeferredFlagOptions } from './deferred'
export { bindDismiss } from './dismiss'
export type { DismissTarget, DismissOptions } from './dismiss'

// How a gallery's cards fall into sections, and the shapes `controls/gallery` takes.
export { gallerySections } from './gallery'
export type { GalleryFamily, GalleryItem, GallerySection } from './gallery'

// A computed result as the screen shows it (three figures, noise as 0, no `e`) and the copy handler that
// gives a shown result's full value. Inputs keep records/core's numberText.
export { RESULT_FIGURES, NOISE, PLAIN_MIN, PLAIN_MAX, largestOf, isNoise, resultText, copyFullValues } from './results'
export type { CopyEventLike, ResultTextOptions } from './results'

// A checkbox's states, what a press gives and the lengths of its drawing: what Checkbox.vue sits on.
export { checkState, ariaChecked, nextChecked, isCheckboxKey, checkboxLengths } from './checkbox'
export type { CheckState, CheckboxLengths } from './checkbox'
