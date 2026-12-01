import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type VideoProps_ = typeof __propDef.props;
export { VideoProps_ as VideoProps };
export type VideoEvents = typeof __propDef.events;
export type VideoSlots = typeof __propDef.slots;
export default class Video extends SvelteComponentTyped<VideoProps_, VideoEvents, VideoSlots> {
}
