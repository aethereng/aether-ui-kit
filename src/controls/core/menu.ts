/* Framework-free core for the Menu control: the keyboard model, as pure functions over plain data.
 * No Vue, no DOM.
 *
 * A menu's keyboard contract is small but exact: arrows wrap, disabled
 * items are skipped rather than landed on and ignored (a disabled item with a hint is the exception: it
 * is landed on, so its reason can be read, and still never activated), Home/End are not optional, Escape closes and
 * returns focus to the trigger, and Tab closes rather than moving inside. Written once and tested
 * without a browser, because every one of those is a thing a hand-rolled menu forgets. */

export interface MenuItem {
  id: string
  label: string
  disabled?: boolean
  /** Renders as a divider; never focusable, never activatable, skipped by every movement. */
  separator?: boolean
  /** Makes the row words rather than an action: never focusable, never activatable, skipped by every
   *  movement and by typeahead, and read by a screen reader as the text it is. `'note'` draws the
   *  label in the soft ink at the size of an item's second line (a method line, a build line);
   *  `'heading'` draws it as a caption in capitals over the items that follow it. */
  text?: 'note' | 'heading'
  /** Makes the item a toggle: a `menuitemcheckbox` whose `aria-checked` says this, drawn with a check
   *  before its label while it is on. A pick still reports `select`; the caller flips the state. */
  checked?: boolean
  /** Makes the item a link: an `<a role="menuitem">` that Enter follows. A disabled one has none. */
  href?: string
  /** The link's `target`, as the caller gives it. Read only with `href`. */
  target?: string
  /** The link's `rel`, as the caller gives it. Read only with `href`. */
  rel?: string
  /** A quieter second line under the label, saying what is behind the item: read as its description. */
  line?: string
  /** Why the item cannot be picked now. Drawn only while the item is disabled, as a second line under the
   *  label (after `line` when both are set), and read as its description. A disabled item with a hint
   *  stays reachable by the arrows and typeahead, so a keyboard or screen-reader user can reach the
   *  reason; it is still never activated. An enabled item draws no hint. */
  hint?: string
  /** The words a pick puts on the clipboard. The pick still reports `select`; the item then says how the
   *  copy went, "Copied" or "Not copied", for 1.5 s with the menu open, and the menu then closes. */
  copy?: string
  /** Whatever the caller dispatches on. The kit never reads it. */
  data?: unknown
}

/** The hint an item draws: its `hint` while it is disabled, else none. */
export function disabledHint(item: MenuItem): string | undefined {
  return item.disabled && item.hint ? item.hint : undefined
}

/** What the component should do. `id` is set for 'move'; for 'activate' it is the item activated. */
export interface MenuKeyResult {
  kind: 'move' | 'activate' | 'close' | 'none'
  id?: string
}

/** Items a cursor may actually land on. A separator, a text row or a disabled row is still rendered. A
 *  disabled row with a hint is landed on (the APG allows a focusable disabled menu item), so the reason
 *  it gives can be read; `menuKey` still never activates it. */
export function focusableItems(items: readonly MenuItem[]): MenuItem[] {
  return items.filter((i) => !i.separator && !i.text && (!i.disabled || disabledHint(i) !== undefined))
}

/* Movement wraps in both directions: wrapping is the behaviour a menu is expected to have. */
function step(items: readonly MenuItem[], cursorId: string | null, delta: 1 | -1): string | null {
  const list = focusableItems(items)
  if (!list.length) return null
  const at = list.findIndex((i) => i.id === cursorId)
  // No cursor yet: Down opens on the first item, Up on the last.
  if (at === -1) return (delta === 1 ? list[0] : list[list.length - 1])!.id
  return list[(at + delta + list.length) % list.length]!.id
}

export function firstItem(items: readonly MenuItem[]): string | null {
  return focusableItems(items)[0]?.id ?? null
}

export function lastItem(items: readonly MenuItem[]): string | null {
  const list = focusableItems(items)
  return list[list.length - 1]?.id ?? null
}

/* The whole model, in one function. `key` is a KeyboardEvent.key value.
 *
 * Tab returns 'close' rather than 'none': a menu that stays open while focus walks out from under
 * it leaves an orphaned surface floating over the page, which is the failure people notice and
 * cannot explain. Letting the browser then move focus normally is the component's job, which is
 * why 'close' says nothing about preventing the default. */
export function menuKey(
  items: readonly MenuItem[],
  key: string,
  cursorId: string | null,
): MenuKeyResult {
  switch (key) {
    case 'ArrowDown': {
      const id = step(items, cursorId, 1)
      return id ? { kind: 'move', id } : { kind: 'none' }
    }
    case 'ArrowUp': {
      const id = step(items, cursorId, -1)
      return id ? { kind: 'move', id } : { kind: 'none' }
    }
    case 'Home': {
      const id = firstItem(items)
      return id ? { kind: 'move', id } : { kind: 'none' }
    }
    case 'End': {
      const id = lastItem(items)
      return id ? { kind: 'move', id } : { kind: 'none' }
    }
    case 'Enter':
    case ' ': {
      /* Activating nothing is 'none', not 'activate' with no id: a caller destructuring `id` and
         dispatching on it would otherwise fire an action for undefined. */
      if (!cursorId) return { kind: 'none' }
      const item = items.find((i) => i.id === cursorId)
      if (!item || item.disabled || item.separator || item.text) return { kind: 'none' }
      return { kind: 'activate', id: cursorId }
    }
    case 'Escape':
    case 'Tab':
      return { kind: 'close' }
    default:
      return { kind: 'none' }
  }
}

/** A printable character that should feed typeahead: one grapheme, no modifier combination. */
export function isTypeaheadKey(key: string): boolean {
  return key.length === 1 && key !== ' '
}

/* Typeahead: jump to the next item whose label starts with what has been typed, wrapping past the
 * end. Searching from the item AFTER the cursor is what makes repeatedly pressing the same letter
 * cycle through matches instead of sticking on the first one. It reads only an id and a label, so a
 * caller with its own list of rows can use it too. */
export function typeahead(
  rows: readonly { id: string; label: string }[],
  query: string,
  cursorId: string,
): string | null {
  if (!query) return null
  const q = query.toLowerCase()
  const start = rows.findIndex((r) => r.id === cursorId)
  const n = rows.length
  for (let step = 1; step <= n; step++) {
    const row = rows[(start + step + n) % n]
    if (row && row.label.toLowerCase().startsWith(q)) return row.id
  }
  return null
}
