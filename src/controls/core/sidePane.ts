// The rules under SidePane, with no framework: which form a window's width gives the pane, and how its
// sheet moves between three heights by key and by drag. SidePane.vue listens to the window and the
// handle and asks these.

/** A side pane's form: a column beside the main area, a panel that pushes it aside, or a sheet over its foot. */
export type SidePaneForm = 'column' | 'panel' | 'sheet'

/** The heights of the sheet, from the shortest: a strip of one line, half the holder, the whole holder. */
export type SheetHeight = 'peek' | 'half' | 'full'

export const SHEET_HEIGHTS: readonly SheetHeight[] = ['peek', 'half', 'full']

/** The narrowest window, in CSS pixels, that shows the pane as a column. */
export const COLUMN_FROM = 1280
/** The narrowest window, in CSS pixels, that shows the pane as a panel; anything narrower shows a sheet. */
export const PANEL_FROM = 768

/** The form a window this wide gives the pane. */
export function paneForm(width: number): SidePaneForm {
  if (width >= COLUMN_FROM) return 'column'
  return width >= PANEL_FROM ? 'panel' : 'sheet'
}

/** The height a key on the handle moves the sheet to, or null for a key the handle leaves alone. Up grows and Down
 *  shrinks, stopping at the ends; Home is the peek and End is full; Enter and Space step up and come round from full
 *  to the peek, so one key reaches every height. */
export function heightForKey(current: SheetHeight, key: string): SheetHeight | null {
  const i = SHEET_HEIGHTS.indexOf(current)
  const last = SHEET_HEIGHTS.length - 1
  switch (key) {
    case 'ArrowUp':
      return SHEET_HEIGHTS[Math.min(i + 1, last)]!
    case 'ArrowDown':
      return SHEET_HEIGHTS[Math.max(i - 1, 0)]!
    case 'Home':
      return SHEET_HEIGHTS[0]!
    case 'End':
      return SHEET_HEIGHTS[last]!
    case 'Enter':
    case ' ':
      return SHEET_HEIGHTS[(i + 1) % SHEET_HEIGHTS.length]!
    default:
      return null
  }
}

/** The height whose size is nearest a dragged size, all in one unit. A tie goes to the shorter height. */
export function nearestHeight(size: number, sizes: Readonly<Record<SheetHeight, number>>): SheetHeight {
  return SHEET_HEIGHTS.reduce((best, h) => (Math.abs(sizes[h] - size) < Math.abs(sizes[best] - size) ? h : best))
}

/** How far a press on the handle may move, in CSS pixels, and still count as a tap, which steps the sheet up. */
export const TAP_SLOP = 4
