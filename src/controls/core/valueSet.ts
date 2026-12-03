/* A set of values a control moves through: NumberField's arrows and commit, and Slider's track, when a
 * caller gives `values`. One rule for both, so a slider and the number box beside it agree on every
 * member and every neighbour.
 *
 * The set may arrive unsorted, with a member twice, and need not be evenly spaced. It is read as its
 * finite members in ascending order, each once; spacing plays no part.
 *
 * Framework-free: no DOM and no Vue. */

/** The set as the controls use it: its finite members, ascending, each once. */
export function valueSet(values: readonly number[]): number[] {
  return [...new Set(values.filter((v) => Number.isFinite(v)))].sort((a, b) => a - b)
}

/** The index of the member nearest `x`; between two members at the same distance, the larger. -1 for an
 *  empty set. `set` is a `valueSet`. */
export function nearestIndex(set: readonly number[], x: number): number {
  let at = -1
  let gap = Infinity
  for (let i = 0; i < set.length; i++) {
    const d = Math.abs(set[i]! - x)
    if (d <= gap) {
      at = i
      gap = d
    } else break
  }
  return at
}

/** The member after `x` (`dir` 1) or before it (`dir` -1), whether or not `x` is a member; undefined past
 *  the end. `set` is a `valueSet`. */
export function neighbour(set: readonly number[], x: number, dir: 1 | -1): number | undefined {
  if (dir > 0) return set.find((v) => v > x)
  for (let i = set.length - 1; i >= 0; i--) if (set[i]! < x) return set[i]
  return undefined
}
