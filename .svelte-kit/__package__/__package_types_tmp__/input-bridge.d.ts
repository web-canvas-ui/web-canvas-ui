import type { AccessibilitySnapshot, InputEvents, InputLayout, TextControlProps, WebInputBridge as WebInputBridgeContract } from './types';
/**
 * The CSS that makes the transparent element lay its text out where the Canvas drawing puts it: same
 * font metrics, same horizontal inset. Left to the browser default font, a click is converted into a
 * character index for one layout while the caret is painted for another, so the caret lands on the
 * wrong glyph (and typing looks one character behind). Pure so it can be checked without a DOM.
 */
export declare function overlayTextStyle(props: TextControlProps, multiline: boolean): Record<string, string>;
export declare class WebInputBridge implements WebInputBridgeContract {
    readonly nativeEmailCaret = true;
    private readonly mounted;
    private readonly accessible;
    private readonly alerts;
    private readonly errors;
    private readonly popupOverlays;
    private popupPointerHandler;
    private readonly fileInputs;
    private readonly originalDisplay;
    private overlayHidden;
    private selectionTracked;
    private readonly overlay;
    private readonly selectionStyle;
    private dialogElement;
    private dialogId;
    private returnFocus;
    private returnFocusId;
    private dialogCancel;
    private pointerInteraction;
    private suppressSelectRing;
    constructor(overlay: HTMLElement);
    mount(id: string, props: TextControlProps, layout: InputLayout, events: InputEvents): () => void;
    update(id: string, props: TextControlProps, layout: InputLayout): void;
    pickFiles(accept: string | undefined, multiple: boolean, onChange: (files: File[]) => void): void;
    focus(id: string): void;
    focusControl(id: string): boolean;
    focusedPopupLayer(): number | undefined;
    setOverlayVisible(visible: boolean): void;
    prepareAccessibility(dialogId: string | undefined): void;
    syncAccessibility(snapshot: AccessibilitySnapshot): void;
    syncPopupOverlays(overlays: Array<{
        x: number;
        y: number;
        width: number;
        height: number;
        layer: number;
    }>, handlePointer: (type: 'down' | 'move' | 'up' | 'cancel' | 'leave', event: PointerEvent) => void): void;
    private updateAccessible;
    private setError;
    private removeError;
    private dialogFocusable;
    private readonly handleDialogKey;
    private unmount;
    destroy(): void;
    private readonly handlePointerModality;
    private readonly handleKeyboardModality;
    private find;
    private readonly handleInput;
    private readonly handleSelection;
    /**
     * `select` only fires when a range is created, so the interactions that just move the caret —
     * clicking into the text, arrow keys, Home/End — report nothing, and the drawn caret stays pinned
     * to wherever the last edit left it. `selectionchange` is the event that actually tracks the
     * caret; it is document-scoped, hence one shared listener refcounted over the mounted controls
     * (re-adding the same callback would be a no-op, and unmounting one must not stop the others).
     */
    private trackSelections;
    private untrackSelections;
    private readonly handleSelectionChange;
    private readonly handleFocus;
    private readonly handleBlur;
    private readonly handleTextareaScroll;
    private readonly handleInputScroll;
}
