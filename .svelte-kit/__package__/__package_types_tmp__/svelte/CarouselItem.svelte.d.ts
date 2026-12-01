import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CarouselItemProps_ = typeof __propDef.props;
export { CarouselItemProps_ as CarouselItemProps };
export type CarouselItemEvents = typeof __propDef.events;
export type CarouselItemSlots = typeof __propDef.slots;
export default class CarouselItem extends SvelteComponentTyped<CarouselItemProps_, CarouselItemEvents, CarouselItemSlots> {
}
