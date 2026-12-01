import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CanvasViewProps_ = typeof __propDef.props;
export { CanvasViewProps_ as CanvasViewProps };
export type CanvasViewEvents = typeof __propDef.events;
export type CanvasViewSlots = typeof __propDef.slots;
export default class CanvasView extends SvelteComponentTyped<CanvasViewProps_, CanvasViewEvents, CanvasViewSlots> {
}
