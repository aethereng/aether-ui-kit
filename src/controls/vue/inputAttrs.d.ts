import { type ComputedRef } from 'vue';
/** `split` 'control' (the default) sends the control's attributes above to the input and the rest to
 *  the wrapper; 'layout' keeps `class` and `style` on the wrapper and sends the rest to the input. */
export declare function useInputAttrs(split?: 'control' | 'layout'): {
    inputAttrs: ComputedRef<Record<string, unknown>>;
    rootAttrs: ComputedRef<Record<string, unknown>>;
};
