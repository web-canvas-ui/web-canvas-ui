import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type ScrollViewProps_ = typeof __propDef.props;
export { ScrollViewProps_ as ScrollViewProps };
export type ScrollViewEvents = typeof __propDef.events;
export type ScrollViewSlots = typeof __propDef.slots;
export default class ScrollView extends SvelteComponentTyped<ScrollViewProps_, ScrollViewEvents, ScrollViewSlots> {
}
