/** A side pane's form: a column beside the main area, a panel that pushes it aside, or a sheet over its foot. */
export type SidePaneForm = 'column' | 'panel' | 'sheet';
/** The heights of the sheet, from the shortest: a strip of one line, half the holder, the whole holder. */
export type SheetHeight = 'peek' | 'half' | 'full';
export declare const SHEET_HEIGHTS: readonly SheetHeight[];
/** The narrowest window, in CSS pixels, that shows the pane as a column. */
export declare const COLUMN_FROM = 1280;
/** The narrowest window, in CSS pixels, that shows the pane as a panel; anything narrower shows a sheet. */
export declare const PANEL_FROM = 768;
/** The form a window this wide gives the pane. */
export declare function paneForm(width: number): SidePaneForm;
/** The height a key on the handle moves the sheet to, or null for a key the handle leaves alone. Up grows and Down
 *  shrinks, stopping at the ends; Home is the peek and End is full; Enter and Space step up and come round from full
 *  to the peek, so one key reaches every height. */
export declare function heightForKey(current: SheetHeight, key: string): SheetHeight | null;
/** The height whose size is nearest a dragged size, all in one unit. A tie goes to the shorter height. */
export declare function nearestHeight(size: number, sizes: Readonly<Record<SheetHeight, number>>): SheetHeight;
/** How far a press on the handle may move, in CSS pixels, and still count as a tap, which steps the sheet up. */
export declare const TAP_SLOP = 4;
