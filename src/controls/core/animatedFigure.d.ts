/** Puts every animation under `root` at `seconds` from its start, its own delay counted, so the picture shows the
 *  frame it shows that long after it begins. A time below zero, or not a number, is the first frame. A browser
 *  without `getAnimations` leaves each animation at its first frame. */
export declare function holdFrame(root: Element, seconds: number): void;
