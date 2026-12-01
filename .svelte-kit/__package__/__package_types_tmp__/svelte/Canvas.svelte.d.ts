import { SvelteComponentTyped } from "svelte";
import type { CanvasExportOptions } from '../canvas-handle';
declare const __propDef: {
    props: {
        getCanvas?: () => HTMLCanvasElement | null;
        requestRender?: () => void;
        toDataURL?: (optionsOrType?: CanvasExportOptions | string, quality?: number) => string;
        toBlob?: (optionsOrType?: CanvasExportOptions | string, quality?: number) => Promise<Blob>;
    };
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
export type CanvasProps = typeof __propDef.props;
export type CanvasEvents = typeof __propDef.events;
export type CanvasSlots = typeof __propDef.slots;
export default class Canvas extends SvelteComponentTyped<CanvasProps, CanvasEvents, CanvasSlots> {
    get getCanvas(): () => HTMLCanvasElement | null;
    get requestRender(): () => void;
    get toDataURL(): (optionsOrType?: CanvasExportOptions | string, quality?: number) => string;
    get toBlob(): (optionsOrType?: CanvasExportOptions | string, quality?: number) => Promise<Blob>;
}
export {};
