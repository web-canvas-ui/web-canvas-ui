import type {
    AccessibleControl,
    AccessibilitySnapshot,
    InputEvents,
    InputLayout,
    TextControlProps,
    WebInputBridge as WebInputBridgeContract,
} from './types';
import { parseNumberDraft } from './components/InputNumber/logic';
import { measureTextareaLayout } from './components/Input/textarea-layout';
import { inputClearBounds } from './components/Input/size';
import { canvasFont, DEFAULT_FONT_FAMILY } from './components/draw-utils';

interface MountedInput {
    element: HTMLInputElement | HTMLTextAreaElement;
    events: InputEvents;
    previousValue: string;
    composing: boolean;
    compositionValue: string | null;
    textareaLayoutKey?: string;
}

interface MountedAccessible {
    element: HTMLButtonElement | HTMLInputElement | HTMLSelectElement;
    ring: HTMLDivElement;
    control: AccessibleControl;
}

let nextErrorId = 0;
let nextRadioGroupId = 0;

/**
 * The CSS that makes the transparent element lay its text out where the Canvas drawing puts it: same
 * font metrics, same horizontal inset. Left to the browser default font, a click is converted into a
 * character index for one layout while the caret is painted for another, so the caret lands on the
 * wrong glyph (and typing looks one character behind). Pure so it can be checked without a DOM.
 */
/**
 * Every framework bridge that renders a native text overlay must apply this style inline.
 * A plain VNode/editor style adapter must also:
 * - reset `padding: 0` before spreading this result, so platform styles cannot shift text;
 * - preserve the native caret by reporting `InputEvents.nativeCaret(true)`;
 * - forward value, selection, horizontal-scroll and textarea-layout events;
 * - restore the native selection after controlled value updates.
 *
 * These values are part of the Canvas/input coordinate contract, not visual defaults.
 */
export function overlayTextStyle(
    props: TextControlProps,
    multiline: boolean,
): Record<string, string> {
    // DatePicker declares neither `padding` nor `fontFamily`; its drawing hard-codes 8px / default font.
    const padding = 'padding' in props && typeof props.padding === 'number' ? props.padding : 8;
    const fontSize = typeof props.fontSize === 'number' ? props.fontSize : 14;
    const declaredFont =
        'fontFamily' in props && typeof props.fontFamily === 'string' ? props.fontFamily : '';
    const fontFamily = declaredFont || DEFAULT_FONT_FAMILY;
    return {
        fontFamily,
        fontSize: `${fontSize}px`,
        letterSpacing: '0px',
        fontKerning: 'auto',
        textRendering: 'auto',
        paddingLeft: `${padding}px`,
        paddingRight: `${padding}px`,
        // Match the Canvas line box so native selection painting stays aligned with its text.
        lineHeight: '1.35',
        ...(multiline
            ? {
                  paddingTop: `${padding}px`,
                  paddingBottom: `${padding}px`,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  overflowWrap: 'break-word',
                  wordBreak: 'break-all',
                  tabSize: '8',
                  scrollbarColor: 'transparent transparent',
              }
            : {}),
    };
}

export class WebInputBridge implements WebInputBridgeContract {
    readonly nativeEmailCaret = true;
    readonly requiresNumberStepperControls = true;
    private readonly mounted = new Map<string, MountedInput>();
    private readonly radioGroupPrefix = `canvas-ui-${++nextRadioGroupId}:`;
    private readonly accessible = new Map<string, MountedAccessible>();
    private readonly alerts = new Map<string, HTMLDivElement>();
    private readonly errors = new Map<string, HTMLSpanElement>();
    private readonly popupOverlays: HTMLDivElement[] = [];
    private popupPointerHandler:
        | ((type: 'down' | 'move' | 'up' | 'cancel' | 'leave', event: PointerEvent) => void)
        | undefined;
    private readonly fileInputs = new Set<HTMLInputElement>();
    private readonly originalDisplay: string;
    private overlayHidden = false;
    private selectionTracked = 0;
    private readonly overlay: HTMLElement;
    private readonly selectionStyle: HTMLStyleElement;
    private dialogElement: HTMLDivElement | null = null;
    private dialogId: string | undefined;
    private returnFocus: HTMLElement | null = null;
    private returnFocusId: string | undefined;
    private dialogCancel: (() => void) | undefined;
    private pointerInteraction = false;
    private suppressSelectRing = false;

    constructor(overlay: HTMLElement) {
        this.overlay = overlay;
        this.originalDisplay = overlay.style.display;
        this.selectionStyle = overlay.ownerDocument.createElement('style');
        this.selectionStyle.textContent = `
            [data-canvas-ui-text-overlay]::selection {
                color: transparent;
                -webkit-text-fill-color: transparent;
                background: rgba(22, 119, 255, 0.32);
            }
            [data-canvas-ui-textarea-overlay]::selection {
                background: transparent;
            }
            [data-canvas-ui-text-overlay]::-webkit-search-cancel-button {
                display: none;
            }
            [data-canvas-ui-pressed-feedback] {
                appearance: none;
                border: 0;
                padding: 0;
                background: transparent;
            }
            [data-canvas-ui-pressed-feedback]:not(:disabled):active {
                opacity: 0.18 !important;
                background: var(--canvas-ui-input-focus-border, #1677ff);
            }
        `;
        overlay.appendChild(this.selectionStyle);
        overlay.ownerDocument.addEventListener('pointerdown', this.handlePointerModality, true);
        overlay.ownerDocument.addEventListener('keydown', this.handleKeyboardModality, true);
        overlay.ownerDocument.fonts?.addEventListener('loadingdone', this.handleFontsLoaded);
    }

    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void {
        this.unmount(id);
        const element = document.createElement(id.startsWith('textarea:') ? 'textarea' : 'input');
        if (
            id.startsWith('input:') ||
            id.startsWith('glassInput:') ||
            id.startsWith('inputNumber:') ||
            id.startsWith('textarea:')
        ) {
            element.setAttribute('data-canvas-ui-text-overlay', '');
        }
        if (id.startsWith('textarea:')) {
            element.setAttribute('data-canvas-ui-textarea-overlay', '');
        }
        if (element instanceof HTMLInputElement) element.autocomplete = 'off';
        Object.assign(element.style, {
            position: 'absolute',
            left: '0',
            top: '0',
            margin: '0',
            padding: '0',
            border: '0',
            outline: '0',
            opacity: '0',
            color: 'transparent',
            caretColor: 'transparent',
            background: 'transparent',
            boxSizing: 'border-box',
            transformOrigin: '0 0',
            pointerEvents: 'auto',
        });
        element.addEventListener('input', this.handleInput);
        element.addEventListener('compositionstart', this.handleCompositionStart);
        element.addEventListener('compositionend', this.handleCompositionEnd);
        element.addEventListener('select', this.handleSelection);
        element.addEventListener('focus', this.handleFocus);
        element.addEventListener('blur', this.handleBlur);
        element.addEventListener('keydown', this.handleTextKey);
        element.addEventListener('scroll', this.handleInputScroll);
        if (element instanceof HTMLTextAreaElement) {
            element.addEventListener('scroll', this.handleTextareaScroll);
        }
        this.trackSelections();
        this.mounted.set(id, {
            element,
            events,
            previousValue: '',
            composing: false,
            compositionValue: null,
        });
        this.overlay.appendChild(element);
        this.update(id, props, layout);
        return () => this.unmount(id);
    }

    update(id: string, props: TextControlProps, layout: InputLayout): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        const { element } = mounted;
        const value = props.value ?? props.defaultValue ?? '';
        if (element instanceof HTMLInputElement) {
            element.type = id.startsWith('datePicker:')
                ? 'date'
                : 'type' in props
                  ? (props.type ?? 'text')
                  : 'text';
            if (id.startsWith('datePicker:')) {
                element.min = 'minDate' in props ? (props.minDate ?? '') : '';
                element.max = 'maxDate' in props ? (props.maxDate ?? '') : '';
            }
        }
        element.readOnly = 'readOnly' in props && props.readOnly === true;
        if (id.startsWith('inputNumber:') && element instanceof HTMLInputElement) {
            element.inputMode = 'decimal';
            element.setAttribute('role', 'spinbutton');
            for (const key of ['min', 'max'] as const) {
                const bound =
                    key === 'min'
                        ? 'min' in props
                            ? props.min
                            : undefined
                        : 'max' in props
                          ? props.max
                          : undefined;
                if (typeof bound === 'number')
                    element.setAttribute(`aria-value${key}`, String(bound));
                else element.removeAttribute(`aria-value${key}`);
            }
            const numeric = parseNumberDraft(value);
            if (typeof numeric === 'number') element.setAttribute('aria-valuenow', String(numeric));
            else element.removeAttribute('aria-valuenow');
        }
        element.placeholder = props.placeholder ?? '';
        element.setAttribute('aria-label', props.ariaLabel || props.placeholder || 'Canvas input');
        if (layout.description) element.setAttribute('aria-description', layout.description);
        else element.removeAttribute('aria-description');
        if (layout.expanded !== undefined)
            element.setAttribute('aria-expanded', String(layout.expanded));
        else element.removeAttribute('aria-expanded');
        const error =
            '_formError' in props && typeof props._formError === 'string'
                ? props._formError
                : undefined;
        this.setError(id, element, error);
        if (
            id.startsWith('inputNumber:') &&
            '_numberInvalid' in props &&
            props._numberInvalid === true
        )
            element.setAttribute('aria-invalid', 'true');
        const description = this.errors.get(id);
        if (description) description.hidden = !layout.visible;
        element.disabled = props.disabled ?? false;
        const maxLength = 'maxLength' in props ? props.maxLength : undefined;
        if (typeof maxLength === 'number' && Number.isInteger(maxLength) && maxLength >= 0) {
            element.maxLength = maxLength;
        } else {
            element.removeAttribute('maxLength');
        }
        if (!mounted.composing) {
            if (element.value !== value) element.value = value;
            mounted.previousValue = element.value;
        }
        const multiline = element instanceof HTMLTextAreaElement;
        const singleLine =
            (id.startsWith('input:') ||
                id.startsWith('glassInput:') ||
                id.startsWith('inputNumber:')) &&
            element instanceof HTMLInputElement;
        const nativeCaret = multiline || singleLine;
        if (multiline || singleLine) mounted.events.nativeCaret?.(nativeCaret);
        if (!layout.visible && element === this.overlay.ownerDocument.activeElement) element.blur();
        Object.assign(element.style, {
            display: layout.visible ? 'block' : 'none',
            width: `${layout.width}px`,
            height: `${layout.height}px`,
            transform: `matrix(${layout.transform.join(',')})`,
            zIndex: String(layout.popupLayer ?? 0),
            clipPath: layout.clipPath ?? '',
            resize: 'none',
            whiteSpace: multiline ? 'pre-wrap' : 'normal',
            ...overlayTextStyle(props, multiline),
            opacity: multiline || singleLine ? '1' : '0',
            webkitTextFillColor: multiline || singleLine ? 'transparent' : '',
            caretColor: nativeCaret
                ? (props.color ?? 'var(--canvas-ui-input-color, #333)')
                : 'transparent',
            appearance:
                element instanceof HTMLInputElement && element.type === 'number' ? 'textfield' : '',
            ...(!multiline &&
            'clearable' in props &&
            props.clearable &&
            !props.disabled &&
            !props.readOnly &&
            value
                ? { paddingRight: `${layout.width - inputClearBounds(layout.width).x}px` }
                : {}),
        });
        if (singleLine) mounted.events.horizontalScroll?.(element.scrollLeft);
        if (multiline) {
            element.wrap = 'soft';
            this.reportTextareaLayout(mounted, element);
        }
    }

    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: File[]) => void,
    ): void {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept ?? '';
        input.multiple = multiple;
        Object.assign(input.style, {
            position: 'fixed',
            width: '1px',
            height: '1px',
            opacity: '0',
            pointerEvents: 'none',
        });
        const cleanup = () => {
            input.removeEventListener('change', handleChange);
            input.removeEventListener('cancel', cleanup);
            input.remove();
            this.fileInputs.delete(input);
        };
        const handleChange = () => {
            const files = Array.from(input.files ?? []);
            cleanup();
            if (files.length) onChange(files);
        };
        input.addEventListener('change', handleChange, { once: true });
        input.addEventListener('cancel', cleanup, { once: true });
        this.fileInputs.add(input);
        this.overlay.ownerDocument.body.appendChild(input);
        input.click();
    }

    focus(id: string): void {
        this.mounted.get(id)?.element.focus();
    }

    focusControl(id: string): boolean {
        const element =
            this.mounted.get(id)?.element ??
            this.accessible.get(id)?.element ??
            [...this.accessible].find(([key]) => key.startsWith(`${id}:`))?.[1].element;
        if (!element || element.disabled || element.style.display === 'none') return false;
        element.focus();
        return this.overlay.ownerDocument.activeElement === element;
    }

    focusedPopupLayer(): number | undefined {
        const active = this.overlay.ownerDocument.activeElement;
        if (!(active instanceof HTMLElement) || !this.overlay.contains(active)) return undefined;
        const index = Number(active.style.zIndex);
        return index >= 3 && index % 2 === 1 ? (index - 1) / 2 : undefined;
    }

    setOverlayVisible(visible: boolean): void {
        if (visible) {
            if (!this.overlayHidden) return;
            this.overlay.style.display = this.originalDisplay;
            this.overlayHidden = false;
            return;
        }
        if (this.overlayHidden) return;

        const activeElement = this.overlay.ownerDocument.activeElement;
        if (activeElement instanceof HTMLElement && this.overlay.contains(activeElement)) {
            activeElement.blur();
        }
        this.overlay.style.display = 'none';
        this.overlayHidden = true;
    }

    prepareAccessibility(dialogId: string | undefined): void {
        if (!this.dialogId && dialogId) {
            const active = this.overlay.ownerDocument.activeElement;
            this.returnFocus = active instanceof HTMLElement ? active : null;
            this.returnFocusId = [...this.accessible.entries()].find(
                ([, item]) => item.element === active,
            )?.[0];
        }
    }

    syncAccessibility(snapshot: AccessibilitySnapshot): void {
        const previousDialogId = this.dialogId;
        const nextDialogId = snapshot.dialog?.id;
        if (nextDialogId && !this.dialogElement) {
            const element = this.overlay.ownerDocument.createElement('div');
            element.setAttribute('role', 'dialog');
            element.setAttribute('aria-modal', 'true');
            element.tabIndex = -1;
            Object.assign(element.style, {
                position: 'absolute',
                inset: '0',
                pointerEvents: 'none',
            });
            element.addEventListener('keydown', this.handleDialogKey);
            this.overlay.appendChild(element);
            this.dialogElement = element;
        }
        if (this.dialogElement && snapshot.dialog) {
            this.dialogElement.setAttribute('aria-label', snapshot.dialog.label);
            this.dialogCancel = snapshot.dialog.cancel;
        }
        const activeIds = new Set(snapshot.controls.map((control) => control.id));
        const newSearch = snapshot.controls.find(
            (control) => control.kind === 'search' && !this.accessible.has(control.id),
        );
        const activeElement = this.overlay.ownerDocument.activeElement;
        const removedSearch = [...this.accessible]
            .find(
                ([id, mounted]) =>
                    id.endsWith(':search') &&
                    !activeIds.has(id) &&
                    mounted.element === activeElement,
            )?.[0]
            .slice(0, -':search'.length);
        const removedUploadButton = [...this.accessible]
            .find(
                ([id, mounted]) =>
                    id.includes(':remove:') &&
                    !activeIds.has(id) &&
                    mounted.element === activeElement,
            )?.[0]
            .split(':remove:')[0];
        for (const [id, mounted] of this.accessible) {
            if (activeIds.has(id)) continue;
            mounted.element.remove();
            mounted.ring.remove();
            this.removeError(id);
            this.accessible.delete(id);
        }
        for (const control of snapshot.controls) this.updateAccessible(control);

        const parent = nextDialogId ? this.dialogElement : this.overlay;
        if (!parent) return;
        const alerts = snapshot.alerts ?? [];
        const activeAlerts = new Set(alerts.map((alert) => alert.id));
        for (const [id, element] of this.alerts) {
            if (!activeAlerts.has(id)) {
                element.remove();
                this.alerts.delete(id);
            }
        }
        for (const alert of alerts) {
            let element = this.alerts.get(alert.id);
            if (!element) {
                element = this.overlay.ownerDocument.createElement('div');
                Object.assign(element.style, {
                    position: 'absolute',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                    clipPath: 'inset(50%)',
                });
                this.alerts.set(alert.id, element);
            }
            const role = alert.assertive ? 'alert' : 'status';
            if (element.getAttribute('role') !== role) element.setAttribute('role', role);
            if (element.textContent !== alert.text) element.textContent = alert.text;
            if (element.parentElement !== parent) parent.appendChild(element);
        }
        if (!nextDialogId && this.dialogElement) {
            for (const mounted of this.mounted.values()) {
                if (this.dialogElement.contains(mounted.element))
                    this.overlay.appendChild(mounted.element);
            }
            for (const mounted of this.accessible.values()) {
                if (this.dialogElement.contains(mounted.element))
                    this.overlay.appendChild(mounted.element);
            }
        }
        const elements = snapshot.order.flatMap((id) => {
            const element = this.mounted.get(id)?.element ?? this.accessible.get(id)?.element;
            return element ? [element] : [];
        });
        const wanted = new Set<Element>(elements);
        let next: Element | null = null;
        for (const element of [...elements].reverse()) {
            let nextWanted = element.nextElementSibling;
            while (nextWanted && !wanted.has(nextWanted))
                nextWanted = nextWanted.nextElementSibling;
            if (element.parentElement !== parent || nextWanted !== next)
                parent.insertBefore(element, next);
            next = element;
        }
        const orderedIds = new Set(snapshot.order);
        for (const [id, description] of this.errors) {
            const target = nextDialogId && orderedIds.has(id) ? parent : this.overlay;
            if (description.parentElement !== target) target.appendChild(description);
        }
        if (!nextDialogId && this.dialogElement) {
            this.dialogElement.removeEventListener('keydown', this.handleDialogKey);
            this.dialogElement.remove();
            this.dialogElement = null;
            this.dialogCancel = undefined;
        }
        this.dialogId = nextDialogId;
        if (previousDialogId && !nextDialogId) {
            const target = this.returnFocusId
                ? this.accessible.get(this.returnFocusId)?.element
                : this.returnFocus;
            if (target?.isConnected) target.focus();
            this.returnFocus = null;
            this.returnFocusId = undefined;
        } else if (removedUploadButton) {
            this.accessible.get(removedUploadButton)?.element.focus();
        } else if (removedSearch) {
            this.suppressSelectRing = this.pointerInteraction;
            try {
                this.accessible.get(removedSearch)?.element.focus();
            } finally {
                this.suppressSelectRing = false;
            }
        } else if (newSearch) {
            this.accessible.get(newSearch.id)?.element.focus();
        }
    }

    syncPopupOverlays(
        overlays: Array<{ x: number; y: number; width: number; height: number; layer: number }>,
        handlePointer: (
            type: 'down' | 'move' | 'up' | 'cancel' | 'leave',
            event: PointerEvent,
        ) => void,
    ): void {
        this.popupPointerHandler = handlePointer;
        while (this.popupOverlays.length > overlays.length) this.popupOverlays.pop()?.remove();
        overlays.forEach((overlay, index) => {
            let element = this.popupOverlays[index];
            if (!element) {
                element = this.overlay.ownerDocument.createElement('div');
                element.dataset.canvasUiPopupCover = '';
                Object.assign(element.style, {
                    position: 'absolute',
                    pointerEvents: 'auto',
                    touchAction: 'none',
                });
                for (const [name, type] of [
                    ['pointerdown', 'down'],
                    ['pointermove', 'move'],
                    ['pointerup', 'up'],
                    ['pointercancel', 'cancel'],
                    ['pointerleave', 'leave'],
                ] as const) {
                    element.addEventListener(name, (event) =>
                        this.popupPointerHandler?.(type, event),
                    );
                }
                this.overlay.appendChild(element);
                this.popupOverlays.push(element);
            }
            Object.assign(element.style, {
                left: `${overlay.x}px`,
                top: `${overlay.y}px`,
                width: `${overlay.width}px`,
                height: `${overlay.height}px`,
                zIndex: String(overlay.layer * 2),
            });
        });
    }

    private updateAccessible(control: AccessibleControl): void {
        let mounted = this.accessible.get(control.id);
        if (mounted && mounted.control.kind !== control.kind) {
            mounted.element.remove();
            mounted.ring.remove();
            this.removeError(control.id);
            this.accessible.delete(control.id);
            mounted = undefined;
        }
        if (!mounted) {
            const document = this.overlay.ownerDocument;
            const element =
                control.kind === 'button' || control.kind === 'switch'
                    ? document.createElement('button')
                    : control.kind === 'select'
                      ? document.createElement('select')
                      : document.createElement('input');
            if (element instanceof HTMLButtonElement) element.type = 'button';
            if (element instanceof HTMLInputElement) {
                element.type =
                    control.kind === 'slider'
                        ? 'range'
                        : control.kind === 'search'
                          ? 'search'
                          : control.kind === 'radio'
                            ? 'radio'
                            : 'checkbox';
            }
            const ring = document.createElement('div');
            ring.setAttribute('aria-hidden', 'true');
            Object.assign(ring.style, {
                position: 'absolute',
                left: '0',
                top: '0',
                pointerEvents: 'none',
                outline: '2px solid #1677ff',
                outlineOffset: '2px',
                display: 'none',
                transformOrigin: '0 0',
                boxSizing: 'border-box',
            });
            Object.assign(element.style, {
                position: 'absolute',
                left: '0',
                top: '0',
                margin: '0',
                opacity: '0',
                pointerEvents: 'none',
                transformOrigin: '0 0',
                boxSizing: 'border-box',
            });
            const item: MountedAccessible = { element, ring, control };
            element.addEventListener('focus', () => {
                if (item.control.kind === 'search')
                    item.element.style.boxShadow = 'inset 0 -2px #91baff';
                else if (
                    (item.control.kind !== 'select' || !this.suppressSelectRing) &&
                    (!item.control.hidePointerFocusRing || !this.pointerInteraction)
                )
                    item.ring.style.display = 'block';
                item.control.focus?.();
            });
            element.addEventListener('blur', () => {
                item.ring.style.display = 'none';
                if (item.control.kind === 'search')
                    item.element.style.boxShadow = 'inset 0 -1px #e3e7ed';
                item.control.blur?.();
            });
            element.addEventListener('click', () => {
                if (item.control.kind === 'button' || item.control.kind === 'switch')
                    item.control.activate?.();
            });
            element.addEventListener('change', () => {
                if (item.control.kind === 'checkbox' || item.control.kind === 'radio')
                    item.control.activate?.();
                else if (item.control.kind === 'select') item.control.change?.(item.element.value);
            });
            element.addEventListener('input', () => {
                if (item.control.kind === 'slider' || item.control.kind === 'search')
                    item.control.change?.(item.element.value);
            });
            element.addEventListener('keydown', (event) => {
                if (!(event instanceof KeyboardEvent)) return;
                if (event.isComposing) return;
                if (event.key === 'Escape' && item.control.close) {
                    event.preventDefault();
                    event.stopPropagation();
                    item.control.close();
                } else if (
                    item.control.keyDown &&
                    (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter')
                ) {
                    event.preventDefault();
                    event.stopPropagation();
                    item.control.keyDown(event.key);
                }
            });
            this.overlay.appendChild(ring);
            this.overlay.appendChild(element);
            this.accessible.set(control.id, item);
            mounted = item;
        }
        mounted.control = control;
        const { element, ring } = mounted;
        element.setAttribute('aria-label', control.label);
        if (control.layout.description)
            element.setAttribute('aria-description', control.layout.description);
        else element.removeAttribute('aria-description');
        element.disabled = control.disabled;
        if (control.expanded !== undefined)
            element.setAttribute('aria-expanded', String(control.expanded));
        else element.removeAttribute('aria-expanded');
        element.style.pointerEvents = control.pointerInteractive ? 'auto' : 'none';
        if (control.pressedFeedback) element.setAttribute('data-canvas-ui-pressed-feedback', '');
        else element.removeAttribute('data-canvas-ui-pressed-feedback');
        if (control.kind === 'switch') {
            element.setAttribute('role', 'switch');
            element.setAttribute('aria-checked', String(Boolean(control.checked)));
        }
        if (control.vertical) element.setAttribute('aria-orientation', 'vertical');
        else element.removeAttribute('aria-orientation');
        if (element instanceof HTMLInputElement) {
            if (control.kind === 'search') {
                const value = String(control.value ?? '');
                if (element.value !== value) element.value = value;
                element.placeholder = control.label;
                Object.assign(element.style, {
                    opacity: '1',
                    pointerEvents: 'auto',
                    background: '#fff',
                    color: '#333',
                    border: '0',
                    outline: 'none',
                    boxShadow:
                        element === this.overlay.ownerDocument.activeElement
                            ? 'inset 0 -2px #91baff'
                            : 'inset 0 -1px #e3e7ed',
                    padding: '0 8px',
                    font: canvasFont(14),
                });
            }
            if (control.kind === 'radio')
                element.name = this.radioGroupPrefix + (control.group ?? control.id);
            if (control.kind === 'radio' || control.kind === 'checkbox')
                element.checked = Boolean(control.checked);
            if (control.kind === 'slider') {
                element.min = String(control.min);
                element.max = String(control.max);
                element.step = String(control.step);
                element.value = String(control.value);
            }
        }
        if (element instanceof HTMLSelectElement) {
            const options = control.options ?? [];
            const signature = JSON.stringify([options, control.label]);
            let placeholderValue = '__canvas_ui_placeholder__';
            while (options.some((option) => option.value === placeholderValue))
                placeholderValue += '_';
            if (element.dataset.options !== signature) {
                element.replaceChildren();
                const placeholder = this.overlay.ownerDocument.createElement('option');
                placeholder.value = placeholderValue;
                placeholder.textContent = control.label;
                placeholder.disabled = true;
                element.appendChild(placeholder);
                for (const option of options) {
                    const item = this.overlay.ownerDocument.createElement('option');
                    item.value = option.value;
                    item.textContent = option.label;
                    item.disabled = option.disabled === true;
                    element.appendChild(item);
                }
                element.dataset.options = signature;
            }
            const value = String(control.value ?? '');
            element.value = options.some((option) => option.value === value)
                ? value
                : placeholderValue;
        }
        this.setError(control.id, element, control.error);
        const { width, height, transform, clipPath } = control.layout;
        const position = {
            width: `${width}px`,
            height: `${height}px`,
            transform: `matrix(${transform.join(',')})`,
            clipPath: clipPath ?? '',
            zIndex: String(control.layout.popupLayer ?? 0),
        };
        Object.assign(element.style, position);
        Object.assign(ring.style, position);
    }

    private setError(id: string, element: HTMLElement, message: string | undefined): void {
        if (!message) {
            this.removeError(id);
            element.removeAttribute('aria-invalid');
            element.removeAttribute('aria-describedby');
            return;
        }
        let description = this.errors.get(id);
        if (!description) {
            description = this.overlay.ownerDocument.createElement('span');
            description.id = `canvas-ui-error-${++nextErrorId}`;
            description.setAttribute('aria-live', 'polite');
            Object.assign(description.style, {
                position: 'absolute',
                width: '1px',
                height: '1px',
                overflow: 'hidden',
                clipPath: 'inset(50%)',
            });
            this.overlay.appendChild(description);
            this.errors.set(id, description);
        }
        if (description.textContent !== message) description.textContent = message;
        element.setAttribute('aria-invalid', 'true');
        element.setAttribute('aria-describedby', description.id);
    }

    private removeError(id: string): void {
        this.errors.get(id)?.remove();
        this.errors.delete(id);
    }

    private dialogFocusable(): HTMLElement[] {
        if (!this.dialogElement) return [];
        const elements = Array.from(
            this.dialogElement.querySelectorAll<HTMLElement>('input, textarea, select, button'),
        );
        const visible = elements.filter(
            (element) =>
                !('disabled' in element && element.disabled) && element.style.display !== 'none',
        );
        return visible.filter((element) => {
            if (!(element instanceof HTMLInputElement) || element.type !== 'radio') return true;
            const group = visible.filter(
                (item): item is HTMLInputElement =>
                    item instanceof HTMLInputElement &&
                    item.type === 'radio' &&
                    item.name === element.name,
            );
            return element === (group.find((item) => item.checked) ?? group[0]);
        });
    }

    private readonly handleDialogKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            this.dialogCancel?.();
        } else if (event.key === 'Tab') {
            const items = this.dialogFocusable();
            if (!items.length) {
                event.preventDefault();
                this.dialogElement?.focus();
                return;
            }
            const index = items.indexOf(this.overlay.ownerDocument.activeElement as HTMLElement);
            const next = event.shiftKey
                ? index <= 0
                    ? items.length - 1
                    : index - 1
                : index < 0 || index === items.length - 1
                  ? 0
                  : index + 1;
            event.preventDefault();
            items[next].focus();
        }
    };

    private unmount(id: string): void {
        const mounted = this.mounted.get(id);
        if (!mounted) return;
        const { element } = mounted;
        element.removeEventListener('input', this.handleInput);
        element.removeEventListener('compositionstart', this.handleCompositionStart);
        element.removeEventListener('compositionend', this.handleCompositionEnd);
        element.removeEventListener('select', this.handleSelection);
        element.removeEventListener('focus', this.handleFocus);
        element.removeEventListener('blur', this.handleBlur);
        element.removeEventListener('keydown', this.handleTextKey);
        element.removeEventListener('scroll', this.handleInputScroll);
        if (element instanceof HTMLTextAreaElement) {
            element.removeEventListener('scroll', this.handleTextareaScroll);
        }
        this.untrackSelections();
        element.remove();
        this.removeError(id);
        this.mounted.delete(id);
    }

    destroy(): void {
        this.setOverlayVisible(true);
        this.overlay.ownerDocument.removeEventListener(
            'pointerdown',
            this.handlePointerModality,
            true,
        );
        this.overlay.ownerDocument.removeEventListener(
            'keydown',
            this.handleKeyboardModality,
            true,
        );
        this.overlay.ownerDocument.fonts?.removeEventListener(
            'loadingdone',
            this.handleFontsLoaded,
        );
        for (const id of this.mounted.keys()) this.unmount(id);
        for (const item of this.accessible.values()) {
            item.element.remove();
            item.ring.remove();
        }
        this.accessible.clear();
        this.alerts.forEach((element) => element.remove());
        this.alerts.clear();
        this.popupOverlays.forEach((element) => element.remove());
        this.popupOverlays.length = 0;
        this.popupPointerHandler = undefined;
        for (const id of this.errors.keys()) this.removeError(id);
        this.dialogElement?.removeEventListener('keydown', this.handleDialogKey);
        this.dialogElement?.remove();
        this.dialogElement = null;
        this.fileInputs.forEach((input) => input.remove());
        this.fileInputs.clear();
        this.selectionStyle.remove();
    }

    private readonly handlePointerModality = () => {
        this.pointerInteraction = true;
        for (const item of this.accessible.values()) {
            if (item.control.kind === 'select' || item.control.hidePointerFocusRing)
                item.ring.style.display = 'none';
        }
    };

    private readonly handleFontsLoaded = () => {
        queueMicrotask(() => {
            for (const mounted of this.mounted.values()) {
                if (mounted.element instanceof HTMLTextAreaElement) {
                    mounted.textareaLayoutKey = undefined;
                    this.reportTextareaLayout(mounted, mounted.element);
                }
            }
        });
    };

    private readonly handleKeyboardModality = () => {
        this.pointerInteraction = false;
        const active = this.overlay.ownerDocument.activeElement;
        for (const item of this.accessible.values()) {
            if (
                item.element === active &&
                (item.control.kind === 'select' ||
                    (item.control.kind !== 'search' && item.control.hidePointerFocusRing))
            )
                item.ring.style.display = 'block';
        }
    };

    private find(target: EventTarget | null): MountedInput | undefined {
        for (const mounted of this.mounted.values()) {
            if (mounted.element === target) return mounted;
        }

        return undefined;
    }

    private reportTextareaLayout(mounted: MountedInput, element: HTMLTextAreaElement): void {
        mounted.events.scroll(
            element.scrollTop,
            element.scrollHeight,
            element.clientHeight,
            element.clientWidth,
        );
        if (!mounted.events.textareaLayout || element.clientWidth <= 0) return;
        const padding = parseFloat(element.style.paddingLeft);
        const width = Math.max(
            1,
            Math.min(parseFloat(element.style.width), element.clientWidth) - padding * 2,
        );
        const text = element.value || element.placeholder;
        const font = `${element.style.fontSize} ${element.style.fontFamily}`;
        const cursor = element.selectionStart ?? text.length;
        const key = JSON.stringify([text, font, width]);
        if (key === mounted.textareaLayoutKey) return;
        const layout = measureTextareaLayout(text, font, width, cursor);
        if (!layout) return;
        mounted.textareaLayoutKey = key;
        mounted.events.textareaLayout({ text, font, width, cursor, layout });
    }

    private readonly handleTextKey = (event: Event) => {
        if (
            !(event instanceof KeyboardEvent) ||
            event.isComposing ||
            (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
        )
            return;
        const mounted = this.find(event.currentTarget);
        if (!mounted?.events.keyDown) return;
        event.preventDefault();
        mounted.events.keyDown(event.key);
    };

    private readonly handleInput = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (mounted) {
            if (mounted.composing || ('isComposing' in event && event.isComposing === true)) return;
            if (mounted.compositionValue !== null) {
                const compositionValue = mounted.compositionValue;
                mounted.compositionValue = null;
                if (mounted.element.value === compositionValue) return;
            }
            if (
                mounted.element instanceof HTMLInputElement &&
                mounted.element.type === 'date' &&
                (mounted.element.validity.rangeUnderflow ||
                    mounted.element.validity.rangeOverflow ||
                    mounted.element.validity.badInput)
            )
                return;
            mounted.previousValue = mounted.element.value;
            mounted.events.input(
                mounted.element.value,
                mounted.element.selectionStart ?? mounted.element.value.length,
            );
            if (mounted.element instanceof HTMLInputElement && mounted.element.type !== 'date')
                mounted.events.horizontalScroll?.(mounted.element.scrollLeft);
            if (mounted.element instanceof HTMLTextAreaElement)
                this.reportTextareaLayout(mounted, mounted.element);
        }
    };

    private readonly handleCompositionStart = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (!mounted) return;
        mounted.composing = true;
        mounted.compositionValue = null;
    };

    private readonly handleCompositionEnd = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (!mounted) return;
        mounted.composing = false;
        mounted.compositionValue = mounted.element.value;
        if (mounted.previousValue === mounted.element.value) return;
        mounted.previousValue = mounted.element.value;
        mounted.events.input(
            mounted.element.value,
            mounted.element.selectionStart ?? mounted.element.value.length,
        );
        if (mounted.element instanceof HTMLTextAreaElement)
            this.reportTextareaLayout(mounted, mounted.element);
    };

    private readonly handleSelection = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (!mounted) return;
        mounted.events.selection(
            mounted.element.selectionStart ?? mounted.element.value.length,
            mounted.element.selectionEnd ?? undefined,
        );
    };

    /**
     * `select` only fires when a range is created, so the interactions that just move the caret —
     * clicking into the text, arrow keys, Home/End — report nothing, and the drawn caret stays pinned
     * to wherever the last edit left it. `selectionchange` is the event that actually tracks the
     * caret; it is document-scoped, hence one shared listener refcounted over the mounted controls
     * (re-adding the same callback would be a no-op, and unmounting one must not stop the others).
     */
    private trackSelections(): void {
        if (this.selectionTracked++ === 0) {
            this.overlay.ownerDocument.addEventListener(
                'selectionchange',
                this.handleSelectionChange,
            );
        }
    }

    private untrackSelections(): void {
        if (--this.selectionTracked === 0) {
            this.overlay.ownerDocument.removeEventListener(
                'selectionchange',
                this.handleSelectionChange,
            );
        }
    }

    private readonly handleSelectionChange = () => {
        const active = this.overlay.ownerDocument.activeElement;
        if (!(active instanceof HTMLInputElement) && !(active instanceof HTMLTextAreaElement)) {
            return;
        }
        const mounted = this.find(active);
        if (!mounted) return;
        mounted.events.selection(
            mounted.element.selectionStart ?? mounted.element.value.length,
            mounted.element.selectionEnd ?? undefined,
        );
    };

    private readonly handleFocus = (event: Event) => this.find(event.currentTarget)?.events.focus();
    private readonly handleBlur = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (!mounted) return;
        const element = mounted.element;
        if (
            element instanceof HTMLInputElement &&
            element.type === 'date' &&
            (element.validity.rangeUnderflow ||
                element.validity.rangeOverflow ||
                element.validity.badInput)
        ) {
            element.reportValidity();
            element.value = mounted.previousValue;
            if (element === this.overlay.ownerDocument.activeElement) {
                const next = event instanceof FocusEvent ? event.relatedTarget : null;
                if (next instanceof HTMLElement && next.isConnected) next.focus();
                if (element === this.overlay.ownerDocument.activeElement) element.blur();
                return;
            }
        }
        mounted.events.blur();
    };
    private readonly handleTextareaScroll = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (mounted?.element instanceof HTMLTextAreaElement) {
            this.reportTextareaLayout(mounted, mounted.element);
        }
    };

    private readonly handleInputScroll = (event: Event) => {
        const mounted = this.find(event.currentTarget);
        if (mounted?.element instanceof HTMLInputElement && mounted.element.type !== 'date')
            mounted.events.horizontalScroll?.(mounted.element.scrollLeft);
    };
}
