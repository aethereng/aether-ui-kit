/* The text of a computed result on screen, and the full value a copy of it gives.
 *
 * THREE SIGNIFICANT FIGURES. A result is read, never typed back, so the figures past the third tell a
 * reader nothing they can use. An input keeps its twelve (`numberText` in records/core), since it is
 * typed back and compared.
 *
 * NOISE PRINTS AS 0. A solver's zero is seldom exactly zero: 1.388e-20 beside a moment of 46.9 is
 * rounding residue. A value whose size is under NOISE of the largest size among the values of the same
 * quantity prints as 0. Which values are one quantity is the caller's to know, so the caller hands the
 * largest over; `largestOf` reads it from a list.
 *
 * NO `e` ON SCREEN. A value whose size, once rounded, is from PLAIN_MIN to PLAIN_MAX prints plainly;
 * outside that range it prints as a mantissa times ten to a superscript power: 1.2×10⁻⁴.
 *
 * ONE COLUMN, ONE LAST PLACE (`{ column: true }`). A column of a table is read down its decimal points
 * and compared by size, so its values print to one last place: the place of the third significant
 * figure of the column's largest value, which the caller hands over as `largest`. The largest keeps its
 * three figures; every other value is rounded to the same place, so -20.96 beside 46.8 prints -21.0,
 * where alone it prints -21, and a small value shows no figure finer than the largest is good to.
 * Three figures in each value would give each row a last place of its own. Outside the plain range the
 * column shares the largest's power of ten: 0.45×10⁵ under 1.23×10⁵.
 *
 * COPY GIVES THE FULL VALUE. A result drawn in a <data> element with its full value in `value`
 * (FigureLine draws each value so) is copied at full precision when the copy goes through
 * `copyFullValues`. Exports read the numbers themselves and never this text.
 *
 * Framework-free: `copyFullValues` reads the document's selection and nothing else of the page. */

/** The significant figures a result shows. */
export const RESULT_FIGURES = 3
/** A value under this fraction of the largest value of its quantity prints as 0. */
export const NOISE = 1e-9
/** The smallest size, once rounded, that prints plainly. */
export const PLAIN_MIN = 0.001
/** The largest size, once rounded, that prints plainly. */
export const PLAIN_MAX = 99999

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
}

/** How `resultText` prints a value. */
export interface ResultTextOptions {
  /** The value is one of a column whose largest size is `largest`: it prints to the last place the
   *  largest prints to, so the column reads with one number of decimals. */
  column?: boolean
}

const superscript = (power: number): string => [...String(power)].map((c) => SUPERSCRIPT[c]).join('')
/** A printed zero carries no sign: -0.04 rounded to one decimal prints 0.0. */
const unsignedZero = (text: string): string => (Number(text) === 0 ? text.replace('-', '') : text)

/** The largest size among finite values: what `resultText` judges noise against. 0 for none. */
export function largestOf(values: Iterable<number>): number {
  let largest = 0
  for (const v of values) if (Number.isFinite(v) && Math.abs(v) > largest) largest = Math.abs(v)
  return largest
}

/** Whether a value is noise beside the largest value of its quantity: under NOISE of its size. */
export function isNoise(value: number, largest: number): boolean {
  return Math.abs(value) < NOISE * Math.abs(largest)
}

/**
 * A computed result as the screen shows it: RESULT_FIGURES significant figures; 0 for noise beside
 * `largest`, the largest size among the values of the same quantity (with none given, only an exact
 * zero prints as 0); plain from PLAIN_MIN to PLAIN_MAX, else a mantissa ×10 to a superscript power.
 * Not a number prints `NaN`, and an infinity `∞` with its sign. With `column`, and a `largest` that is
 * not 0, the value prints to the column's last place (columnText).
 */
export function resultText(value: number, largest = 0, options: ResultTextOptions = {}): string {
  if (Number.isNaN(value)) return 'NaN'
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞'
  if (options.column && largest !== 0 && Number.isFinite(largest)) return columnText(value, largest)
  if (value === 0 || isNoise(value, largest)) return '0'
  const rounded = Number(value.toPrecision(RESULT_FIGURES))
  const size = Math.abs(rounded)
  if (size >= PLAIN_MIN && size <= PLAIN_MAX) return String(rounded)
  const [mantissa, power] = rounded.toExponential(RESULT_FIGURES - 1).split('e') as [string, string]
  return `${Number(mantissa)}×10${superscript(Number(power))}`
}

/** A value of a column, printed to the place of the third significant figure of `largest`; a zero
 *  and noise print 0 at that place. Outside the plain range, in the largest's power of ten. */
function columnText(value: number, largest: number): string {
  const power = Number(Math.abs(largest).toExponential(RESULT_FIGURES - 1).split('e')[1])
  const size = Math.abs(Number(largest.toPrecision(RESULT_FIGURES)))
  const zero = value === 0 || isNoise(value, largest)
  if (size >= PLAIN_MIN && size <= PLAIN_MAX) {
    const place = power - (RESULT_FIGURES - 1)
    if (place < 0) return zero ? (0).toFixed(-place) : unsignedZero(value.toFixed(-place))
    const step = 10 ** place
    return zero ? '0' : String(Math.sign(value) * Math.round(Math.abs(value) / step) * step || 0)
  }
  if (zero) return '0'
  return `${unsignedZero((value / 10 ** power).toFixed(RESULT_FIGURES - 1))}×10${superscript(power)}`
}

/** What a copy handler reads of its event; a ClipboardEvent is one. */
export interface CopyEventLike {
  clipboardData: Pick<DataTransfer, 'setData'> | null
  preventDefault(): void
}

/** The <data value> element holding a node, the node itself included; null where none does. */
function dataAround(node: Node): Element | null {
  const el = node.nodeType === 1 ? (node as Element) : node.parentElement
  return el?.closest('data[value]') ?? null
}

/**
 * The text of a copied range as the page lays it out. For one synchronous read the copy is set in a
 * holder off screen: a bare clone of the range's own ancestor (its tag, classes and attributes, no id),
 * beside it, so the copy keeps the styles that break its lines. Its `innerText` is read; where nothing
 * is laid out (no `innerText`), its text content.
 */
function laidOutText(copy: DocumentFragment, near: Node): string {
  const host = near.nodeType === 1 ? (near as Element) : near.parentElement
  const parent = host?.parentNode
  if (!host || !parent) return copy.textContent ?? ''
  const holder = host.cloneNode(false) as HTMLElement
  holder.removeAttribute('id')
  holder.setAttribute('aria-hidden', 'true')
  holder.setAttribute('style', `${holder.getAttribute('style') ?? ''}; position: fixed; left: -100000px; top: 0`)
  holder.appendChild(copy)
  parent.appendChild(holder)
  try {
    return typeof holder.innerText === 'string' ? holder.innerText : (holder.textContent ?? '')
  } finally {
    holder.remove()
  }
}

/**
 * A copy handler that puts each shown result's full value on the clipboard: the selection's text, with
 * the text of every <data value> element in it, whole or in part, replaced by its `value`. A selection
 * inside one such element copies its value. Gives the text it put on the clipboard; null where the
 * selection holds no such element, and the browser's own copy goes ahead untouched. Lines break where
 * the page breaks them.
 */
export function copyFullValues(event: CopyEventLike, selection: Selection | null = globalThis.getSelection?.() ?? null): string | null {
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed || !event.clipboardData) return null
  let text = ''
  let found = false
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i)
    const inside = dataAround(range.commonAncestorContainer)
    if (inside) {
      text += inside.getAttribute('value') ?? ''
      found = true
      continue
    }
    const copy = range.cloneContents()
    for (const d of copy.querySelectorAll('data[value]')) {
      d.textContent = d.getAttribute('value')
      found = true
    }
    text += laidOutText(copy, range.commonAncestorContainer)
  }
  if (!found) return null
  event.clipboardData.setData('text/plain', text)
  event.preventDefault()
  return text
}
