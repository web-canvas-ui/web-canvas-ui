import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CircleProps_ = typeof __propDef.props;
export { CircleProps_ as CircleProps };
export type CircleEvents = typeof __propDef.events;
export type CircleSlots = typeof __propDef.slots;
export default class Circle extends SvelteComponentTyped<CircleProps_, CircleEvents, CircleSlots> {
}
