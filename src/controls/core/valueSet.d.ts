/** The set as the controls use it: its finite members, ascending, each once. */
export declare function valueSet(values: readonly number[]): number[];
/** The index of the member nearest `x`; between two members at the same distance, the larger. -1 for an
 *  empty set. `set` is a `valueSet`. */
export declare function nearestIndex(set: readonly number[], x: number): number;
/** The member after `x` (`dir` 1) or before it (`dir` -1), whether or not `x` is a member; undefined past
 *  the end. `set` is a `valueSet`. */
export declare function neighbour(set: readonly number[], x: number, dir: 1 | -1): number | undefined;
