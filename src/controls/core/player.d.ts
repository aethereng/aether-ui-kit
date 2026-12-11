export declare const DEFAULT_SPEEDS: number[];
export declare function cycleSpeed(speeds: number[], current: number): number;
export declare function isAtEnd(current: number, duration: number, eps?: number): boolean;
export interface ScrubHandle {
    resume: boolean;
}
export declare function beginScrub(playing: boolean): ScrubHandle;
export declare function endScrub(h: ScrubHandle, playing: boolean): boolean;
/** Where an arrow key takes the playhead on a seek line with marks: the starts of the parts the
 *  caller's timeline is made of, such as a spoken text's sentences. Forward goes to the first mark
 *  past the playhead by more than `eps`, or to the end. Back goes to the start of the part the
 *  playhead is in when it is more than `grace` into it, else to the start of the part before, or 0. */
export declare function stepToMark(marks: readonly number[], current: number, duration: number, dir: 1 | -1, grace?: number, eps?: number): number;
