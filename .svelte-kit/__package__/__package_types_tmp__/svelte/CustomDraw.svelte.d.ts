import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CustomDrawProps_ = typeof __propDef.props;
export { CustomDrawProps_ as CustomDrawProps };
export type CustomDrawEvents = typeof __propDef.events;
export type CustomDrawSlots = typeof __propDef.slots;
export default class CustomDraw extends SvelteComponentTyped<CustomDrawProps_, CustomDrawEvents, CustomDrawSlots> {
}
