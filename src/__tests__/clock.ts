/**
 * Waits, busy, until the clock reads a later millisecond than it reads now: at most one millisecond.
 *
 * Vue drops an event at a listener attached in the same millisecond as the event's first listener ran
 * (runtime-dom's patchEvent: an event whose `_vts` is not later than the listener's `attached`). That
 * keeps an event away from a listener attached while the same event was being handled. A test that
 * mounts a part and dispatches a key at once can meet it: the key reaches the element's own listener and
 * is dropped by a listener on an element around it, as RecordField's Escape is on its box. Call this
 * after the mount and before the first event that must reach a listener on an enclosing element.
 */
export function pastThisMillisecond(): void {
  const now = Date.now()
  while (Date.now() === now) {
    // the clock moves on within a millisecond
  }
}
