import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type GridItemProps_ = typeof __propDef.props;
export { GridItemProps_ as GridItemProps };
export type GridItemEvents = typeof __propDef.events;
export type GridItemSlots = typeof __propDef.slots;
export default class GridItem extends SvelteComponentTyped<GridItemProps_, GridItemEvents, GridItemSlots> {
}
