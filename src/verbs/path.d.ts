import type { Json } from './contracts';
/** One step of a path: a field name, or the text inside brackets (an id, or a position when the value is a list). */
export type Step = {
    field: string;
} | {
    bracket: string;
};
/**
 * A dotted path of fields with ids and positions in brackets: `box[b1].Size.width`, `box[b1].Tags[0]`, `box[v1.2].Size`.
 * An id holds no reserved character but the dot (see isValidId), so every id is addressable. Null when the text
 * does not read as a path; an empty text is the root, which has no steps.
 */
export declare function parsePath(text: string): Step[] | null;
/** The value at the path, or undefined where the value holds nothing there. */
export declare function resolvePath(root: Json, steps: readonly Step[]): Json | undefined;
/**
 * Whether text may be the id of a new entity: it is not empty and not the key `__proto__`, which stored content cannot hold
 * (see PROTO_KEY), so an id never sets the prototype of an object that is keyed by it; it does not start with `#`; and it
 * holds no control character and no reserved character except the dot. An id may hold a dot, as v1.2 does: a path reads it
 * inside brackets. It may hold single spaces between other characters, as HE 220 A does; any other whitespace, a space at
 * either end, and two spaces in a row are refused, so two ids never differ by spacing a reader cannot see.
 */
export declare function isValidId(id: string): boolean;
/** Whether text may be the name of a kind, a prefix or a group: an id that holds no dot and no space, since a kind is named as a field of a path. */
export declare function isValidName(name: string): boolean;
/** The refusal of an id isValidId refuses: the one thing it may not be, in one place for every entry that checks. */
export declare const notAnId: (id: string) => string;
