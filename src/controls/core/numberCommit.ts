/* What a number box gives when its text is committed: on Enter, or on leaving the box.
 *
 * Two controls type a number into a box and give it only then: NumberField, and RecordField's number
 * field. They read their text differently (a browser number input, and free text in a unit), so each
 * brings its own reading; the rule that decides what the commit gives is this one, held once:
 *
 *   text that still shows the held number keeps it, exactly: a number shown at fewer digits than it
 *   holds is not rewritten by reading its own text back;
 *   text that reads as the held number keeps it too ("0.10" over 0.1, "-0" over 0);
 *   another number, or a blank box, is given;
 *   text that reads as no number is refused, and nothing is given.
 *
 * Escape puts the held number back where the box holds anything else (`holdsTyped`).
 *
 * Framework-free: no DOM and no Vue. */

/** What committing a number box gives. A blank box gives `null`. */
export type NumberCommit = { kind: 'keep' } | { kind: 'give'; value: number | null } | { kind: 'refuse' }

/** A number box at the moment its text is committed. */
export interface NumberBox {
  /** The text in the box. */
  text: string
  /** The text the held number shows as in the box; '' where it holds none. */
  shown: string
  /** The number held; null or undefined where it holds none. Anything else is held as it is, and given over. */
  held: unknown
  /** The box holds text it cannot read: a browser number input's `validity.badInput`, which reports such text as ''. */
  bad?: boolean
}

/** Reads typed text as a number: null for a blank box, undefined for text that is no finite number. A U+2212 minus reads as '-'. */
export function readNumber(text: string): number | null | undefined {
  const t = text.trim().replace(/−/g, '-')
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}

const KEEP: NumberCommit = { kind: 'keep' }
const REFUSE: NumberCommit = { kind: 'refuse' }

/** What the box gives on commit. `read` is the box's own reading of its text, `readNumber` by default. */
export function numberCommit(box: NumberBox, read: (text: string) => number | null | undefined = readNumber): NumberCommit {
  if (box.bad) return REFUSE
  if (box.text === box.shown) return KEEP
  const value = read(box.text)
  if (value === undefined) return REFUSE
  const held = box.held ?? null
  return value === held ? KEEP : { kind: 'give', value }
}

/** Whether the box holds anything other than the held number's text, which Escape puts back. */
export function holdsTyped(box: NumberBox): boolean {
  return box.bad === true || box.text !== box.shown
}
