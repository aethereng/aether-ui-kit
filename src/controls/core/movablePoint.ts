/* The arithmetic under MovablePoint: a pointer's place on screen mapped into the drawing's user
 * units, and the position an arrow key proposes. Framework-free, with no DOM reads: the part reads
 * the screen matrix and hands it here.
 *
 * @internal MovablePoint's own logic, not part of the package's public API; ./index does not
 * re-export it. */

/** A point in the drawing's user units. */
export interface Point {
  x: number
  y: number
}

/** A 2D affine matrix in SVG's a..f order: screen x = a*x + c*y + e, screen y = b*x + d*y + f. */
export interface Matrix {
  a: number
  b: number
  c: number
  d: number
  e: number
  f: number
}

/** The inverse of a matrix, or null where it has none (a drawing scaled to nothing). */
export function invert(m: Matrix): Matrix | null {
  const det = m.a * m.d - m.b * m.c
  if (!det || !Number.isFinite(det)) return null
  return {
    a: m.d / det,
    b: -m.b / det,
    c: -m.c / det,
    d: m.a / det,
    e: (m.c * m.f - m.d * m.e) / det,
    f: (m.b * m.e - m.a * m.f) / det,
  }
}

/** A point on screen (client pixels) in user units, through the inverse of the drawing's screen matrix. */
export function screenToUser(inverse: Matrix, clientX: number, clientY: number): Point {
  return {
    x: inverse.a * clientX + inverse.c * clientY + inverse.e,
    y: inverse.b * clientX + inverse.d * clientY + inverse.f,
  }
}

/** The arrow keys the point takes, each as a direction on screen: x to the right, y down. */
export const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** The position a key proposes from `from`, by `step` user units, or null for a key the point does not
 *  take. The direction is the screen's: `screen` is the drawing's screen matrix (only `a` and `d` are
 *  read), so in a drawing whose y runs up ArrowUp still moves the point up on screen. With no matrix the
 *  drawing is taken as unflipped. */
export function keyProposal(key: string, from: Point, step: number, screen: Pick<Matrix, 'a' | 'd'> | null): Point | null {
  const dir = ARROWS[key]
  if (!dir) return null
  const sx = screen && screen.a < 0 ? -1 : 1
  const sy = screen && screen.d < 0 ? -1 : 1
  return { x: from.x + dir[0] * step * sx, y: from.y + dir[1] * step * sy }
}
