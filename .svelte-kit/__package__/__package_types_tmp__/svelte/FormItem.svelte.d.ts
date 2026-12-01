import { SvelteComponentTyped } from "svelte";
declare const __propDef: {
    props: Record<string, never>;
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
};
type FormItemProps_ = typeof __propDef.props;
export { FormItemProps_ as FormItemProps };
export type FormItemEvents = typeof __propDef.events;
export type FormItemSlots = typeof __propDef.slots;
export default class FormItem extends SvelteComponentTyped<FormItemProps_, FormItemEvents, FormItemSlots> {
}
