import { type ComputedRef } from 'vue';
/** One half of a caller's attributes, split as useInputAttrs splits them: the input's (`input` true) or
 *  the wrapper's. Read in a render, for a field that draws its wrapper only in some cases and reads the
 *  split only there. */
export declare function attrsHalf(attrs: Record<string, unknown>, split: 'control' | 'layout', input: boolean): Record<string, unknown>;
/** `split` 'control' (the default) sends the control's attributes above to the input and the rest to
 *  the wrapper; 'layout' keeps `class` and `style` on the wrapper and sends the rest to the input. */
export declare function useInputAttrs(split?: 'control' | 'layout'): {
    inputAttrs: ComputedRef<Record<string, unknown>>;
    rootAttrs: ComputedRef<Record<string, unknown>>;
};
