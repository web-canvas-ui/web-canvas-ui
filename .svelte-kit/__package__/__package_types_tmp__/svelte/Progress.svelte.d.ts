import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type ProgressProps_ = typeof __propDef.props;
export { ProgressProps_ as ProgressProps };
export type ProgressEvents = typeof __propDef.events;
export type ProgressSlots = typeof __propDef.slots;
export default class Progress extends SvelteComponentTyped<ProgressProps_, ProgressEvents, ProgressSlots> {
}
