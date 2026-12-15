// Which cells of a record table are drawn in the kit's Tooltip. A cell is where its column cuts its value, the tooltip then
// holding the whole value, and is not where nothing is cut: a table of many rows mounts a tooltip only where there is something
// to say. A tooltip put round a control or taken from it draws the control again, and a control drawn again loses focus. So the
// cell that holds focus keeps its drawing, in a tooltip or not, until focus leaves it, and is then drawn as its value asks: a
// choice stepped through by the arrow keys, or a value given by Enter, keeps the keyboard where it is.

import { ref } from 'vue'

export interface HeldTips {
  /** Whether the cell at `at` (its data-cell), whose tooltip says `tip`, is drawn in a tooltip. Read in a draw. */
  wraps(at: string, tip: string | undefined): boolean
  /** The table's focusin: the cell taking focus, and whether it is drawn in a tooltip. */
  focusIn(event: FocusEvent): void
  /** The table's focusout: the cell is drawn as its value asks, where a draw kept it otherwise. */
  focusOut(): void
}

export function heldTips(): HeldTips {
  /** The cell that holds focus and whether it was in a tooltip when it took focus. Not reactive: a draw reads it. */
  let held: { at: string; tipped: boolean } | null = null
  /** A draw kept the held cell otherwise than its value asks, which the draw after focus leaves puts right. */
  let stale = false
  const left = ref(0)
  return {
    wraps(at, tip) {
      void left.value
      const asked = tip !== undefined
      if (held?.at !== at) return asked
      if (held.tipped !== asked) stale = true
      return held.tipped
    },
    focusIn(event) {
      const el = event.target as HTMLElement
      const at = el.dataset?.cell
      held = at === undefined ? null : { at, tipped: el.parentElement?.classList.contains('aether-tooltip__anchor') === true }
    },
    focusOut() {
      held = null
      if (!stale) return
      stale = false
      left.value++
    },
  }
}
