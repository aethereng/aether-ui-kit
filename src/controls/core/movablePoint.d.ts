/** A point in the drawing's user units. */
export interface Point {
    x: number;
    y: number;
}
/** A 2D affine matrix in SVG's a..f order: screen x = a*x + c*y + e, screen y = b*x + d*y + f. */
export interface Matrix {
    a: number;
    b: number;
    c: number;
    d: number;
    e: number;
    f: number;
}
/** The inverse of a matrix, or null where it has none (a drawing scaled to nothing). */
export declare function invert(m: Matrix): Matrix | null;
/** A point on screen (client pixels) in user units, through the inverse of the drawing's screen matrix. */
export declare function screenToUser(inverse: Matrix, clientX: number, clientY: number): Point;
/** The arrow keys the point takes, each as a direction on screen: x to the right, y down. */
export declare const ARROWS: Readonly<Record<string, readonly [number, number]>>;
/** The position a key proposes from `from`, by `step` user units, or null for a key the point does not
 *  take. The direction is the screen's: `screen` is the drawing's screen matrix (only `a` and `d` are
 *  read), so in a drawing whose y runs up ArrowUp still moves the point up on screen. With no matrix the
 *  drawing is taken as unflipped. */
export declare function keyProposal(key: string, from: Point, step: number, screen: Pick<Matrix, 'a' | 'd'> | null): Point | null;
