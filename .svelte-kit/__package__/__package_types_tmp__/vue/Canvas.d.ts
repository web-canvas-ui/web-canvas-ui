import { type PropType, type VNode as VueVNode } from 'vue';
import type { CanvasFrameHandler, CanvasUIEvent } from '../types';
export interface VueCanvasProps {
    width: number;
    height: number;
    class?: string;
    style?: object | string;
    ariaLabel?: string;
    onFrame?: CanvasFrameHandler;
    onEvent?: (event: CanvasUIEvent) => void;
}
export declare const Canvas: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    width: {
        type: NumberConstructor;
        required: true;
    };
    height: {
        type: NumberConstructor;
        required: true;
    };
    class: {
        type: StringConstructor;
        default: undefined;
    };
    style: {
        type: PropType<object | string>;
        default: undefined;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    onFrame: {
        type: PropType<CanvasFrameHandler>;
        default: undefined;
    };
    onEvent: {
        type: PropType<(event: CanvasUIEvent) => void>;
        default: undefined;
    };
}>, () => VueVNode, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    width: {
        type: NumberConstructor;
        required: true;
    };
    height: {
        type: NumberConstructor;
        required: true;
    };
    class: {
        type: StringConstructor;
        default: undefined;
    };
    style: {
        type: PropType<object | string>;
        default: undefined;
    };
    ariaLabel: {
        type: StringConstructor;
        default: string;
    };
    onFrame: {
        type: PropType<CanvasFrameHandler>;
        default: undefined;
    };
    onEvent: {
        type: PropType<(event: CanvasUIEvent) => void>;
        default: undefined;
    };
}>> & Readonly<{}>, {
    ariaLabel: string;
    style: string | object;
    onFrame: CanvasFrameHandler;
    onEvent: (event: CanvasUIEvent) => void;
    class: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
