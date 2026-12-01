import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type PopoverContentProps_ = typeof __propDef.props;
export { PopoverContentProps_ as PopoverContentProps };
export type PopoverContentEvents = typeof __propDef.events;
export type PopoverContentSlots = typeof __propDef.slots;
export default class PopoverContent extends SvelteComponentTyped<PopoverContentProps_, PopoverContentEvents, PopoverContentSlots> {
}
