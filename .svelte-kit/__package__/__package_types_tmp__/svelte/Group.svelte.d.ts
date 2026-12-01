import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type GroupProps_ = typeof __propDef.props;
export { GroupProps_ as GroupProps };
export type GroupEvents = typeof __propDef.events;
export type GroupSlots = typeof __propDef.slots;
export default class Group extends SvelteComponentTyped<GroupProps_, GroupEvents, GroupSlots> {
}
