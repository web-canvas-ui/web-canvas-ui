import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type TabItemProps_ = typeof __propDef.props;
export { TabItemProps_ as TabItemProps };
export type TabItemEvents = typeof __propDef.events;
export type TabItemSlots = typeof __propDef.slots;
export default class TabItem extends SvelteComponentTyped<TabItemProps_, TabItemEvents, TabItemSlots> {
}
