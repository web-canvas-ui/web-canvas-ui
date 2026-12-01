import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CollapseItemProps_ = typeof __propDef.props;
export { CollapseItemProps_ as CollapseItemProps };
export type CollapseItemEvents = typeof __propDef.events;
export type CollapseItemSlots = typeof __propDef.slots;
export default class CollapseItem extends SvelteComponentTyped<CollapseItemProps_, CollapseItemEvents, CollapseItemSlots> {
}
