import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { BackHandler, Platform, type PointerEvent, type View } from 'react-native';
import { popupPosition } from '../components/Popup/placement';
import { nativePopovers, type NativePopover } from './popover';
import type { NativeCanvasNode } from './scene';

type Box = NativePopover['bounds'];

function contains(box: Box, x: number, y: number) {
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

export function useNativePopovers(
    nodes: NativeCanvasNode[],
    width: number,
    height: number,
    escapeHandledElsewhere: boolean,
    rootRef: RefObject<View | null>,
) {
    const popovers = useMemo(() => nativePopovers(nodes), [nodes]);
    const current = useRef(popovers);
    current.current = popovers;
    const states = useRef(new Map<string, boolean>());
    const hovered = useRef(new Set<string>());
    const focused = useRef(new Set<string>());
    const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
    const sequence = useRef(0);
    const keyboardTrigger = useRef<string | null>(null);
    const [, redraw] = useState(0);

    const isOpen = useCallback(
        (item: NativePopover) => item.open ?? states.current.get(item.key) ?? item.defaultOpen,
        [],
    );
    const request = useCallback(
        (key: string, value: boolean) => {
            const item = current.current.find((entry) => entry.key === key);
            if (!item || (value && item.disabled) || isOpen(item) === value) return;
            if (item.open === undefined) {
                states.current.set(key, value);
                redraw((old) => old + 1);
            }
            item.onOpenChange?.(value);
        },
        [isOpen],
    );
    const clearTimer = useCallback((key: string) => {
        const timer = timers.current.get(key);
        if (timer !== undefined) clearTimeout(timer);
        timers.current.delete(key);
    }, []);
    const closeLater = useCallback(
        (key: string) => {
            clearTimer(key);
            timers.current.set(
                key,
                setTimeout(() => {
                    timers.current.delete(key);
                    if (!hovered.current.has(key) && !focused.current.has(key)) request(key, false);
                }, 120),
            );
        },
        [clearTimer, request],
    );
    const setFocus = useCallback(
        (key: string, value: boolean) => {
            const node = nodes.find((item) => item.key === key);
            if (node?.type === 'button' || node?.type === 'glassButton') {
                keyboardTrigger.current = value ? (node.popoverKeys?.at(-1) ?? null) : null;
            }
            for (const popupKey of node?.popoverKeys ?? []) {
                const item = current.current.find((entry) => entry.key === popupKey);
                if (item?.trigger !== 'hover') continue;
                if (value) {
                    focused.current.add(popupKey);
                    clearTimer(popupKey);
                    request(popupKey, true);
                } else {
                    focused.current.delete(popupKey);
                    closeLater(popupKey);
                }
            }
        },
        [nodes, clearTimer, closeLater, request],
    );
    const setPanelFocus = useCallback(
        (key: string, value: boolean) => {
            const item = current.current.find((entry) => entry.key === key);
            if (item?.trigger !== 'hover') return;
            if (value) {
                focused.current.add(key);
                clearTimer(key);
            } else {
                focused.current.delete(key);
                closeLater(key);
            }
        },
        [clearTimer, closeLater],
    );
    const position = useCallback(
        (item: NativePopover) =>
            popupPosition(item.bounds, item.width, item.height, width, height, item.placement),
        [width, height],
    );
    const panelContains = useCallback(
        (item: NativePopover, x: number, y: number) => {
            const p = position(item);
            return (
                isOpen(item) &&
                contains(
                    { left: p.x, top: p.y, right: p.x + item.width, bottom: p.y + item.height },
                    x,
                    y,
                )
            );
        },
        [isOpen, position],
    );
    const locate = useCallback(
        (
            event: PointerEvent,
            root: View | null,
            action: (x: number, y: number) => void,
            discardStale: boolean,
        ) => {
            if (!root) return;
            const { clientX, clientY } = event.nativeEvent;
            const seq = ++sequence.current;
            root.measureInWindow((left, top) => {
                if (!discardStale || seq === sequence.current)
                    action(clientX - left, clientY - top);
            });
        },
        [],
    );
    const onPointerMove = useCallback(
        (event: PointerEvent, root: View | null) => {
            if (event.nativeEvent.pointerType === 'touch') return;
            locate(
                event,
                root,
                (x, y) => {
                    const next = new Set(
                        current.current
                            .filter(
                                (item) =>
                                    item.trigger === 'hover' &&
                                    !item.disabled &&
                                    (contains(item.bounds, x, y) || panelContains(item, x, y)),
                            )
                            .map((item) => item.key),
                    );
                    for (const key of hovered.current) if (!next.has(key)) closeLater(key);
                    for (const key of next) {
                        if (!hovered.current.has(key)) {
                            clearTimer(key);
                            request(key, true);
                        }
                    }
                    hovered.current = next;
                },
                true,
            );
        },
        [locate, panelContains, closeLater, clearTimer, request],
    );
    const onPointerLeave = useCallback(() => {
        sequence.current += 1;
        for (const key of hovered.current) closeLater(key);
        hovered.current.clear();
    }, [closeLater]);
    const onPointerUp = useCallback(
        (event: PointerEvent, root: View | null) => {
            const snapshot = current.current.map((item) => ({ item, open: isOpen(item) }));
            locate(
                event,
                root,
                (x, y) => {
                    const selected = [...snapshot]
                        .reverse()
                        .find(({ item }) => contains(item.bounds, x, y));
                    for (const entry of snapshot) {
                        if (entry !== selected && !panelContains(entry.item, x, y) && entry.open)
                            request(entry.item.key, false);
                    }
                    if (selected && !selected.item.disabled && selected.item.trigger === 'click')
                        request(selected.item.key, !selected.open);
                },
                false,
            );
        },
        [locate, panelContains, isOpen, request],
    );
    const dismiss = useCallback(() => {
        const open = current.current.filter((item) => isOpen(item));
        for (const item of open.reverse()) request(item.key, false);
        return open.length > 0;
    }, [isOpen, request]);
    useEffect(() => {
        if (Platform.OS !== 'web') {
            if (escapeHandledElsewhere) return;
            const listener = BackHandler.addEventListener('hardwareBackPress', dismiss);
            return () => listener.remove();
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !escapeHandledElsewhere && dismiss()) {
                event.preventDefault();
                event.stopPropagation();
            } else if (
                (event.key === 'Enter' || event.key === ' ') &&
                !event.repeat &&
                keyboardTrigger.current
            ) {
                const item = current.current.find((entry) => entry.key === keyboardTrigger.current);
                if (item?.trigger === 'click' && !item.disabled) request(item.key, !isOpen(item));
            }
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
    }, [dismiss, escapeHandledElsewhere, isOpen, request]);
    const hasOpen = popovers.some(isOpen);
    useEffect(() => {
        if (Platform.OS !== 'web' || !hasOpen || escapeHandledElsewhere) return;
        const onOutside = (event: globalThis.PointerEvent) => {
            const root = rootRef.current;
            if (
                root instanceof HTMLElement &&
                event.target instanceof Node &&
                !root.contains(event.target)
            )
                dismiss();
        };
        document.addEventListener('pointerdown', onOutside, true);
        return () => document.removeEventListener('pointerdown', onOutside, true);
    }, [hasOpen, escapeHandledElsewhere, rootRef, dismiss]);
    useEffect(() => {
        const keys = new Set(popovers.map((item) => item.key));
        for (const key of states.current.keys()) if (!keys.has(key)) states.current.delete(key);
        for (const key of timers.current.keys()) if (!keys.has(key)) clearTimer(key);
        for (const key of hovered.current) if (!keys.has(key)) hovered.current.delete(key);
        for (const key of focused.current) if (!keys.has(key)) focused.current.delete(key);
    }, [popovers, clearTimer]);
    useEffect(
        () => () => {
            for (const timer of timers.current.values()) clearTimeout(timer);
        },
        [],
    );
    return {
        visible: popovers.filter(isOpen),
        popovers,
        isOpen,
        position,
        setFocus,
        setPanelFocus,
        onPointerMove,
        onPointerLeave,
        onPointerUp,
        dismiss,
    };
}
