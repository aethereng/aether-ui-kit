/* How a popover closes the way a menu closes: on Escape, which hands focus back to the control
 * that opened it, or on a press anywhere outside it.
 *
 * `root` holds both the control and the popover, so the press that opened it is not read as a
 * press outside. The press is read in the capture phase, before any handler under it can stop it.
 *
 * The control is found through a getter rather than held: a button wrapped in the kit's Tooltip
 * must be the Tooltip's first child, since that is what the Tooltip anchors to, so there may be no
 * element of the caller's around it to hold.
 *
 * Framework-free: `bindDismiss` puts the listeners on a window and gives back the call that takes
 * them off. `useDismiss` (controls/composables) is the Vue form, bound while a component is
 * mounted. */

export interface DismissTarget {
  /** Whether the popover is open now. */
  isOpen(): boolean
  /** Closes it. */
  close(): void
  /** The element holding both the popover and the control that opens it. */
  root(): Element | null
  /** The control that opens it; it takes focus back when Escape closes the popover. */
  trigger(): HTMLElement | null
}

export interface DismissOptions {
  /**
   * The popover takes Escape before the page under it: the key is marked as used
   * (`preventDefault`), so a page handler that reads `defaultPrevented` can skip the same press.
   * An Escape pressed outside the root is read in the window's capture phase. One pressed inside
   * it goes first to what the popover holds, and is read as it leaves the root: a field that uses
   * it (to put back a value typed and not given) keeps the popover open, and the next Escape
   * closes it. False reads Escape after the page's own handlers and leaves it unmarked; an Escape
   * from inside the root that something has used by then keeps the popover open.
   * Default true.
   */
  first?: boolean
  /**
   * Escape pressed while an input method composes text stays with the composition, where it
   * cancels what is being composed. False closes the popover on it as well. Default true.
   */
  keepComposition?: boolean
}

export function bindDismiss(win: Window, target: DismissTarget, options: DismissOptions = {}): () => void {
  const { first = true, keepComposition = true } = options
  const take = (e: KeyboardEvent): void => {
    if (first) e.preventDefault()
    target.close()
    target.trigger()?.focus()
  }
  /* An Escape from inside the root, waiting to leave it; the root it waits at is where it is read. */
  let held: { e: KeyboardEvent; root: Element } | null = null
  const release = (): void => {
    held?.root.removeEventListener('keydown', onLeave)
    held = null
  }
  const onLeave = (e: Event): void => {
    if (held === null || e !== held.e) return
    const key = held.e
    release()
    if (!key.defaultPrevented && target.isOpen()) take(key)
  }
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !target.isOpen()) return
    if (keepComposition && e.isComposing) return
    const root = target.root()
    if (root && e.target instanceof Node && root.contains(e.target)) {
      if (!first) {
        if (!e.defaultPrevented) take(e)
        return
      }
      release()
      held = { e, root }
      root.addEventListener('keydown', onLeave)
      return
    }
    take(e)
  }
  const onDown = (e: PointerEvent): void => {
    if (!target.isOpen()) return
    const root = target.root()
    if (root && e.target instanceof Node && root.contains(e.target)) return
    target.close()
  }
  win.addEventListener('keydown', onKey, first)
  win.addEventListener('pointerdown', onDown, true)
  return () => {
    release()
    win.removeEventListener('keydown', onKey, first)
    win.removeEventListener('pointerdown', onDown, true)
  }
}
