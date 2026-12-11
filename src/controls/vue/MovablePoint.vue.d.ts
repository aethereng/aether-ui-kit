import type { MovablePointProps } from '../core/types';
declare const _default: import("vue").DefineComponent<MovablePointProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    move: (x: number, y: number) => any;
}, string, import("vue").PublicProps, Readonly<MovablePointProps> & Readonly<{
    onMove?: ((x: number, y: number) => any) | undefined;
}>, {
    r: number;
    disabled: boolean;
    step: number;
    roledescription: string;
    shiftStep: number;
    constrain: (x: number, y: number, from: {
        x: number;
        y: number;
    }) => {
        x: number;
        y: number;
    };
    hit: number;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
