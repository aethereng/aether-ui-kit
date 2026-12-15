import { type Measure, type TableColumn } from '../core';
/** A head's tooltip, none where the head says it all, and whether the head is drawn cut. */
export interface HeadTip {
    tip: string | undefined;
    cut: boolean;
}
/**
 * The tooltip of a column's head, given the unit its head shows ('' for none) and whether heads are held to one line. The
 * measure is the fields' 13.5 px, wider than a head's small type, so a head that just fits may count as cut and carry its
 * words, and none that is cut goes without them.
 */
export declare function headTip(column: Pick<TableColumn, 'head' | 'label'>, unit: string, oneLine: boolean, measure: Measure): HeadTip;
