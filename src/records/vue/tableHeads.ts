// The tooltip of a record table's column head, for RecordTable. A short head (a field's `short`) carries the field's whole
// label. Where heads are held to one line (`wrapHeads` false), a head whose words and unit pass TEXT_CEILING is drawn cut
// with an ellipsis, and carries its whole words: the label, and the unit after it.
import { TEXT_CEILING, isCut, type Measure, type TableColumn } from '../core'

/** A head's tooltip, none where the head says it all, and whether the head is drawn cut. */
export interface HeadTip {
  tip: string | undefined
  cut: boolean
}

/**
 * The tooltip of a column's head, given the unit its head shows ('' for none) and whether heads are held to one line. The
 * measure is the fields' 13.5 px, wider than a head's small type, so a head that just fits may count as cut and carry its
 * words, and none that is cut goes without them.
 */
export function headTip(column: Pick<TableColumn, 'head' | 'label'>, unit: string, oneLine: boolean, measure: Measure): HeadTip {
  const after = unit === '' ? '' : ` (${unit})`
  if (oneLine && isCut(`${column.head}${after}`, TEXT_CEILING, 0, measure)) return { tip: `${column.label}${after}`, cut: true }
  return { tip: column.head === column.label ? undefined : column.label, cut: false }
}
