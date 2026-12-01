import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type TextProps_ = typeof __propDef.props;
export { TextProps_ as TextProps };
export type TextEvents = typeof __propDef.events;
export type TextSlots = typeof __propDef.slots;
export default class Text extends SvelteComponentTyped<TextProps_, TextEvents, TextSlots> {
}
