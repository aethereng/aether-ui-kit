// Framework-free player helpers. Shared by every scrubbable-playback surface
// (a simulation's time steps, a 3-D viewer's playback, and any timeline
// scrubbed view). Pairs with controls/vue/Player.vue. The component is controlled:
// the caller owns current/duration/playing/speed; the player only renders + emits.

export const DEFAULT_SPEEDS = [0.25, 0.5, 1, 2, 4]

export function cycleSpeed(speeds: number[], current: number): number {
  if (!speeds.length) return current
  const i = speeds.indexOf(current)
  return speeds[(i + 1) % speeds.length] ?? speeds[0]!
}

export function isAtEnd(current: number, duration: number, eps = 1e-6): boolean {
  return duration > 0 && current >= duration - eps
}

// Scrub-while-playing puts two writers on one playhead (the drag and the rAF).
// The caller pauses on scrub-start and resumes on scrub-end; this is the same
// bargain both real players make; centralised here so they share one decision.
export interface ScrubHandle {
  resume: boolean
}
export function beginScrub(playing: boolean): ScrubHandle {
  return { resume: playing }
}
export function endScrub(h: ScrubHandle, playing: boolean): boolean {
  return h.resume && !playing
}

/** Where an arrow key takes the playhead on a seek line with marks: the starts of the parts the
 *  caller's timeline is made of, such as a spoken text's sentences. Forward goes to the first mark
 *  past the playhead by more than `eps`, or to the end. Back goes to the start of the part the
 *  playhead is in when it is more than `grace` into it, else to the start of the part before, or 0. */
export function stepToMark(marks: readonly number[], current: number, duration: number, dir: 1 | -1, grace = 1, eps = 1e-6): number {
  const sorted = [...marks].sort((a, b) => a - b)
  if (dir > 0) return sorted.find((m) => m > current + eps) ?? duration
  let k = -1
  for (let i = 0; i < sorted.length; i++) if (sorted[i]! <= current + eps) k = i
  if (k < 0) return 0
  if (current - sorted[k]! > grace) return sorted[k]!
  return k > 0 ? sorted[k - 1]! : 0
}
