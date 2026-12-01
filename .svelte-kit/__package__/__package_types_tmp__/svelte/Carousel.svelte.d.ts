import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type CarouselProps_ = typeof __propDef.props;
export { CarouselProps_ as CarouselProps };
export type CarouselEvents = typeof __propDef.events;
export type CarouselSlots = typeof __propDef.slots;
export default class Carousel extends SvelteComponentTyped<CarouselProps_, CarouselEvents, CarouselSlots> {
}
