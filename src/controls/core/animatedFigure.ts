// The still frame under AnimatedFigure, with no framework: every CSS animation inside a picture put at one moment of
// its loop. AnimatedFigure's style holds those animations paused under reduced motion; this picks the frame they hold.

/** Puts every animation under `root` at `seconds` from its start, its own delay counted, so the picture shows the
 *  frame it shows that long after it begins. A time below zero, or not a number, is the first frame. A browser
 *  without `getAnimations` leaves each animation at its first frame. */
export function holdFrame(root: Element, seconds: number): void {
  if (typeof root.getAnimations !== 'function') return
  const ms = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0
  for (const animation of root.getAnimations({ subtree: true })) animation.currentTime = ms
}
