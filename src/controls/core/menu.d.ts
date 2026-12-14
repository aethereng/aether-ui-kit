export interface MenuItem {
    id: string;
    label: string;
    disabled?: boolean;
    /** Renders as a divider; never focusable, never activatable, skipped by every movement. */
    separator?: boolean;
    /** Makes the row words rather than an action: never focusable, never activatable, skipped by every
     *  movement and by typeahead, and read by a screen reader as the text it is. `'note'` draws the
     *  label in the soft ink at the size of an item's second line (a method line, a build line);
     *  `'heading'` draws it as a caption in capitals over the items that follow it. */
    text?: 'note' | 'heading';
    /** Makes the item a toggle: a `menuitemcheckbox` whose `aria-checked` says this, drawn with a check
     *  before its label while it is on. A pick still reports `select`; the caller flips the state. */
    checked?: boolean;
    /** Makes the item a link: an `<a role="menuitem">` that Enter follows. A disabled one has none. */
    href?: string;
    /** The link's `target`, as the caller gives it. Read only with `href`. */
    target?: string;
    /** The link's `rel`, as the caller gives it. Read only with `href`. */
    rel?: string;
    /** A quieter second line under the label, saying what is behind the item: read as its description. */
    line?: string;
    /** Whatever the caller dispatches on. The kit never reads it. */
    data?: unknown;
}
/** What the component should do. `id` is set for 'move'; for 'activate' it is the item activated. */
export interface MenuKeyResult {
    kind: 'move' | 'activate' | 'close' | 'none';
    id?: string;
}
/** Items a cursor may actually land on. A separator, a text row or a disabled row is still rendered. */
export declare function focusableItems(items: readonly MenuItem[]): MenuItem[];
export declare function firstItem(items: readonly MenuItem[]): string | null;
export declare function lastItem(items: readonly MenuItem[]): string | null;
export declare function menuKey(items: readonly MenuItem[], key: string, cursorId: string | null): MenuKeyResult;
/** A printable character that should feed typeahead: one grapheme, no modifier combination. */
export declare function isTypeaheadKey(key: string): boolean;
export declare function typeahead(rows: readonly {
    id: string;
    label: string;
}[], query: string, cursorId: string): string | null;
