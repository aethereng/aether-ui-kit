import { type CellRefusal, type KindDecl, type Row, type RowValue, type TableColumn, type Units } from '../core';
type __VLS_Props = {
    kind: KindDecl;
    /** Every record of the kind, those the search hides among them. */
    rows: readonly Row[];
    /** Takes the values a change gives a field, one per row: null where every one is taken, else the refusal. With none the
     *  table takes no change. `column` is the column the change was made in: for one number of a vector its `axis`, and
     *  its `label` names the field and the axis, so the app's words can name what changed. */
    run?: (field: string, values: readonly RowValue[], column: TableColumn) => CellRefusal | null;
    units?: Units;
    /**
     * The values a choice column offers: the ids of the kind a reference names, or the column's own values. Given a row, those
     * its cell offers, where a record's own value limits them; with none, every value of the column, which its width reads.
     */
    optionsOf?: (column: TableColumn, row?: Row) => readonly string[];
    /** Cells take changes, where there is a `run` to take them. False shows every cell as its text. */
    editable?: boolean;
    /** The tick column. By default a table that takes changes has one and a table that shows rows only has none. */
    ticks?: boolean;
    /** The row open in the app, marked and brought into sight. */
    openId?: string | null;
    query?: string;
    /** What the table says where it shows no row. */
    empty?: string;
    /** Free-text columns are edited in their cells; false shows them as text. */
    textEdited?: boolean;
    /** The head of the column of ids. */
    idHead?: string;
    /** Heads wrap at their words within their column. False holds each to one line, its column as wide as the head up to
     *  TEXT_CEILING, past which the head is cut and its words are its tooltip. */
    wrapHeads?: boolean;
    /** Declared so the table can tell whether the app listens for `open` (`@open`): each id is then a button, else text. */
    onOpen?: (id: string) => void;
};
type __VLS_PublicProps = __VLS_Props & {
    /** The rows ticked, by id, shown or hidden by the search. Cleared when the table shows another kind. */
    'ticked'?: ReadonlySet<string>;
};
declare const _default: import("vue").DefineComponent<__VLS_PublicProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    open: (id: string) => any;
    "update:ticked": (value: ReadonlySet<string>) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_PublicProps> & Readonly<{
    onOpen?: ((id: string) => any) | undefined;
    "onUpdate:ticked"?: ((value: ReadonlySet<string>) => any) | undefined;
}>, {
    run: (field: string, values: readonly RowValue[], column: TableColumn) => CellRefusal | null;
    onOpen: (id: string) => void;
    empty: string;
    ticks: boolean;
    units: Units;
    optionsOf: (column: TableColumn, row?: Row) => readonly string[];
    editable: boolean;
    openId: string | null;
    query: string;
    textEdited: boolean;
    idHead: string;
    wrapHeads: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
