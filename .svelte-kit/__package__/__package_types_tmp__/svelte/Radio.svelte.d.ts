import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type RadioProps_ = typeof __propDef.props;
export { RadioProps_ as RadioProps };
export type RadioEvents = typeof __propDef.events;
export type RadioSlots = typeof __propDef.slots;
export default class Radio extends SvelteComponentTyped<RadioProps_, RadioEvents, RadioSlots> {
}
