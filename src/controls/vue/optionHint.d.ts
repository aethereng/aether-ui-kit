import { type FunctionalComponent } from 'vue';
export type HintPlacement = 'top' | 'bottom' | 'left' | 'right';
export declare const OptionHint: FunctionalComponent<{
    text?: string;
    placement?: HintPlacement;
}>;
