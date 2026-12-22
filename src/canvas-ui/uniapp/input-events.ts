import { nextTick } from 'vue';
import { measureTextareaLayout } from '../components/Input/textarea-layout';
import { DEFAULT_FONT_FAMILY } from '../components/draw-utils';
import type { TextControlProps } from '../types';
import type { UniInputBridge } from './runtime';

export interface UniNativeInputEvent {
    detail?: { value?: string; cursor?: number; scrollTop?: number; scrollHeight?: number };
    target?: {
        value?: string;
        querySelector?(selector: string): Element | null;
        selectionStart?: number | null;
        selectionEnd?: number | null;
        scrollLeft?: number;
        scrollTop?: number;
        scrollHeight?: number;
        clientHeight?: number;
        clientWidth?: number;
        setSelectionRange?(start: number, end: number): void;
    };
}

function validCursor(cursor: number | null | undefined, length: number): number | undefined {
    if (typeof cursor !== 'number' || !Number.isFinite(cursor) || cursor < 0) return undefined;
    return Math.min(Math.trunc(cursor), length);
}

export function createUniNativeInputEvents(
    getBridge: () => UniInputBridge | null,
    syncEntries: () => void = () => {},
) {
    const composing = new Set<string>();
    const input = (id: string, event: UniNativeInputEvent) => {
        if (composing.has(id)) return;
        const value = event.detail?.value ?? event.target?.value;
        if (typeof value !== 'string') {
            console.error('[canvas-ui/uniapp] Invalid input value.', event);
            return;
        }
        const bridge = getBridge();
        const reportedCursor =
            validCursor(event.detail?.cursor, value.length) ??
            validCursor(event.target?.selectionStart, value.length);
        const previousValue = String(
            bridge?.entry(id)?.props.value ?? bridge?.entry(id)?.props.defaultValue ?? '',
        );
        const insertedFirstText =
            reportedCursor === 0 && previousValue.length === 0 && value.length > 0;
        const cursor = insertedFirstText ? value.length : (reportedCursor ?? value.length);
        const end = insertedFirstText
            ? cursor
            : (validCursor(event.target?.selectionEnd, value.length) ?? cursor);
        bridge?.input(id, value, cursor);
        bridge?.selection(id, cursor, end);
        syncEntries();
        const target = event.target;
        if (target?.setSelectionRange) void nextTick(() => target.setSelectionRange?.(cursor, end));
        syncWebNativeInput(bridge, id, event);
    };
    return {
        input,
        selection: (id: string, event: UniNativeInputEvent) => {
            const bridge = getBridge();
            syncWebNativeInput(bridge, id, event);
            const target = event.target;
            const value = String(
                target?.value ??
                    bridge?.entry(id)?.props.value ??
                    bridge?.entry(id)?.props.defaultValue ??
                    '',
            );
            const cursor = validCursor(target?.selectionStart, value.length);
            if (cursor !== undefined)
                bridge?.selection(
                    id,
                    cursor,
                    validCursor(target?.selectionEnd, value.length) ?? cursor,
                );
        },
        focus: (id: string, event: UniNativeInputEvent = {}) => {
            const bridge = getBridge();
            bridge?.didFocus(id);
            syncEntries();
            syncWebNativeInput(bridge, id, event);
        },
        blur: (id: string) => getBridge()?.didBlur(id),
        compositionStart: (id: string) => composing.add(id),
        compositionEnd: (id: string, event: UniNativeInputEvent) => {
            composing.delete(id);
            input(id, event);
        },
        scroll: (id: string, event: UniNativeInputEvent) => {
            const bridge = getBridge();
            syncUniInputScroll(bridge, id, event);
            syncWebNativeInput(bridge, id, event);
        },
        observeWebScroll: (host: unknown) => {
            if (typeof HTMLElement === 'undefined' || !(host instanceof HTMLElement))
                return () => {};
            const onScroll = (event: Event) => {
                if (
                    typeof HTMLTextAreaElement === 'undefined' ||
                    !(event.target instanceof HTMLTextAreaElement)
                )
                    return;
                const id = event.target
                    .closest('.canvas-ui-native-textarea')
                    ?.getAttribute('data-canvas-input-id');
                if (id) syncWebNativeInput(getBridge(), id, { target: event.target });
            };
            host.addEventListener('scroll', onScroll, true);
            return () => host.removeEventListener('scroll', onScroll, true);
        },
    };
}

export function createUniDateEvents(getBridge: () => UniInputBridge | null) {
    const finish = (id: string) => {
        const bridge = getBridge();
        if (bridge?.entry(id)?.focus) bridge.didBlur(id);
    };
    return {
        open: (id: string) => {
            const bridge = getBridge();
            const entry = bridge?.entry(id);
            if (entry && !entry.props.disabled && entry.layout.visible && !entry.focus)
                bridge?.didFocus(id);
        },
        change: (id: string, event: { detail?: { value?: unknown } }) => {
            const bridge = getBridge();
            const entry = bridge?.entry(id);
            if (!entry || entry.props.disabled || !entry.layout.visible) {
                finish(id);
                return;
            }
            const value = event.detail?.value;
            const match =
                typeof value === 'string'
                    ? /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value)
                    : null;
            if (!match) {
                console.error('[canvas-ui/uniapp] Invalid date picker value.', event);
                finish(id);
                return;
            }
            const date = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
            bridge?.input(id, date, date.length);
            finish(id);
        },
        cancel: (id: string) => {
            const bridge = getBridge();
            const entry = bridge?.entry(id);
            if (
                entry &&
                !entry.props.disabled &&
                entry.layout.visible &&
                (entry.props.value ?? entry.props.defaultValue ?? '') !== ''
            )
                bridge?.input(id, '', 0);
            finish(id);
        },
    };
}

export function syncUniInputScroll(
    bridge: UniInputBridge | null | undefined,
    id: string,
    event: UniNativeInputEvent,
): void {
    const entry = bridge?.entry(id);
    if (!entry || !bridge) return;
    const target = event.target;
    const clientWidth = target?.clientWidth ?? entry.layout.width;
    bridge.scroll(
        id,
        event.detail?.scrollTop ?? target?.scrollTop ?? 0,
        event.detail?.scrollHeight ?? target?.scrollHeight ?? entry.layout.height,
        target?.clientHeight ?? entry.layout.height,
        clientWidth,
        target?.scrollLeft,
    );
    if (!id.startsWith('textarea:')) return;
    const control = bridge.entry(id)?.props ?? entry.props;
    const value = String(target?.value ?? control.value ?? control.defaultValue ?? '');
    const fontSize = typeof control.fontSize === 'number' ? control.fontSize : 14;
    const fontFamily =
        'fontFamily' in control && typeof control.fontFamily === 'string'
            ? control.fontFamily
            : DEFAULT_FONT_FAMILY;
    const padding =
        'padding' in control && typeof control.padding === 'number' ? control.padding : 8;
    const width = Math.max(1, clientWidth - padding * 2);
    const cursor = control.cursorPos ?? value.length;
    const text = value || control.placeholder || '';
    const font = `${fontSize}px ${fontFamily}`;
    const layout = measureTextareaLayout(text, font, width, cursor);
    if (layout) bridge.textareaLayout(id, { text, font, width, cursor, layout });
}

export function syncWebNativeInput(
    bridge: UniInputBridge | null | undefined,
    id: string,
    event: UniNativeInputEvent,
): void {
    const target = event.target;
    if (
        !target ||
        typeof document === 'undefined' ||
        typeof HTMLInputElement === 'undefined' ||
        typeof HTMLTextAreaElement === 'undefined'
    )
        return;
    void nextTick(() => {
        const element =
            target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
                ? target
                : target.querySelector?.('input, textarea');
        if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement))
            return;
        const entry = bridge?.entry(id);
        if (!entry || !bridge) return;
        if (typeof element.selectionStart === 'number')
            bridge.selection(
                id,
                element.selectionStart,
                element.selectionEnd ?? element.selectionStart,
            );
        let paddingWidth = 0;
        let paddingHeight = 0;
        if (element instanceof HTMLTextAreaElement) {
            const padding =
                'padding' in entry.props && typeof entry.props.padding === 'number'
                    ? entry.props.padding
                    : 8;
            paddingWidth = paddingHeight = padding * 2;
            const host = element.closest('.canvas-ui-native-textarea');
            if (host && typeof getComputedStyle === 'function') {
                const style = getComputedStyle(host);
                paddingWidth = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
                paddingHeight = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
            }
        }
        syncUniInputScroll(bridge, id, {
            target: {
                value: element.value,
                scrollLeft: element.scrollLeft,
                scrollTop: element.scrollTop,
                scrollHeight: element.scrollHeight + paddingHeight,
                clientHeight: element.clientHeight + paddingHeight,
                clientWidth: element.clientWidth + paddingWidth,
            },
        });
    });
}

export function uniWebInputAlignment(
    multiline: boolean,
    props: TextControlProps,
    alignTextarea = false,
): Record<string, string> {
    if (typeof document === 'undefined') return {};
    if (!multiline) return { display: 'flex', alignItems: 'center' };
    if (!alignTextarea) return {};
    const padding = 'padding' in props && typeof props.padding === 'number' ? props.padding : 8;
    return {
        paddingLeft: '0',
        paddingRight: '0',
        paddingTop: '0',
        paddingBottom: '0',
        '--canvas-ui-textarea-padding': `${padding}px`,
    };
}
