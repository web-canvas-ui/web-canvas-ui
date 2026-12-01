import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type RectProps_ = typeof __propDef.props;
export { RectProps_ as RectProps };
export type RectEvents = typeof __propDef.events;
export type RectSlots = typeof __propDef.slots;
export default class Rect extends SvelteComponentTyped<RectProps_, RectEvents, RectSlots> {
}
