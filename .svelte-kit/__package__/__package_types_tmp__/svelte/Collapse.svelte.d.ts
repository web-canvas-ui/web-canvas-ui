import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CollapseProps_ = typeof __propDef.props;
export { CollapseProps_ as CollapseProps };
export type CollapseEvents = typeof __propDef.events;
export type CollapseSlots = typeof __propDef.slots;
export default class Collapse extends SvelteComponentTyped<CollapseProps_, CollapseEvents, CollapseSlots> {
}
