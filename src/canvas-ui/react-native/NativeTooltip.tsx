import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Text, View, type PointerEvent } from 'react-native';
import { popupPosition } from '../components/Popup/placement';
import type { NativeCanvasNode } from './scene';
import { nativeTooltips, type NativeTooltip } from './tooltip';

function contains(bounds: NonNullable<NativeTooltip['bounds']>, x: number, y: number) {
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}

export function useNativeTooltips(nodes: NativeCanvasNode[], escapeHandledElsewhere: boolean) {
    const tooltips = useMemo(() => nativeTooltips(nodes), [nodes]);
    const current = useRef(tooltips);
    current.current = tooltips;
    const states = useRef(new Map<string, boolean>());
    const hover = useRef(new Set<string>());
    const focus = useRef(new Set<string>());
    const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
    const sequence = useRef(0);
    const keyboardTrigger = useRef<string | null>(null);
    const [, redraw] = useState(0);

    const clearTimer = useCallback((key: string) => {
        const timer = timers.current.get(key);
        if (timer !== undefined) clearTimeout(timer);
        timers.current.delete(key);
    }, []);
    const request = useCallback((key: string, open: boolean) => {
        const item = current.current.find((entry) => entry.key === key);
        if (!item || (open && item.disabled)) return;
        const previous = item.open ?? states.current.get(key) ?? item.defaultOpen;
        if (previous === open) return;
        if (item.open === undefined) {
            states.current.set(key, open);
            redraw((value) => value + 1);
        }
        item.onOpenChange?.(open);
    }, []);
    const scheduleClose = useCallback(
        (key: string) => {
            clearTimer(key);
            timers.current.set(
                key,
                setTimeout(() => {
                    timers.current.delete(key);
                    if (!hover.current.has(key) && !focus.current.has(key)) request(key, false);
                }, 120),
            );
        },
        [clearTimer, request],
    );
    const setHover = useCallback(
        (keys: string[]) => {
            const next = new Set(keys);
            for (const key of hover.current) {
                const item = current.current.find((entry) => entry.key === key);
                if (!next.has(key) && item?.trigger === 'hover') scheduleClose(key);
            }
            for (const key of next) {
                const item = current.current.find((entry) => entry.key === key);
                if (item?.trigger !== 'hover') continue;
                if (hover.current.has(key)) continue;
                clearTimer(key);
                request(key, true);
            }
            hover.current = next;
        },
        [clearTimer, request, scheduleClose],
    );
    const setFocus = useCallback(
        (key: string, focused: boolean) => {
            const node = nodes.find((item) => item.key === key);
            if (node?.type === 'button' || node?.type === 'glassButton') {
                keyboardTrigger.current = focused ? (node.tooltipKeys?.at(-1) ?? null) : null;
            }
            for (const tooltipKey of node?.tooltipKeys ?? []) {
                const item = current.current.find((entry) => entry.key === tooltipKey);
                if (item?.trigger !== 'hover') continue;
                if (focused) {
                    focus.current.add(tooltipKey);
                    clearTimer(tooltipKey);
                    request(tooltipKey, true);
                } else {
                    focus.current.delete(tooltipKey);
                    scheduleClose(tooltipKey);
                }
            }
        },
        [nodes, clearTimer, request, scheduleClose],
    );
    const hint = useCallback(
        (key: string) => {
            const node = nodes.find((item) => item.key === key);
            const tooltip = tooltips.find((item) => node?.tooltipKeys?.includes(item.key));
            return tooltip && !tooltip.disabled ? tooltip.text : undefined;
        },
        [nodes, tooltips],
    );
    const onPointerMove = useCallback(
        (event: PointerEvent, root: View | null) => {
            if (event.nativeEvent.pointerType === 'touch' || !root) return;
            const { clientX, clientY } = event.nativeEvent;
            const currentSequence = ++sequence.current;
            root.measureInWindow((left, top) => {
                if (currentSequence !== sequence.current) return;
                const x = clientX - left;
                const y = clientY - top;
                const item = [...current.current].reverse().find((tooltip) => {
                    const box = tooltip.bounds;
                    return (
                        !tooltip.disabled &&
                        tooltip.trigger === 'hover' &&
                        box &&
                        x >= box.left &&
                        x <= box.right &&
                        y >= box.top &&
                        y <= box.bottom
                    );
                });
                const marker =
                    item &&
                    nodes.find(
                        (node) =>
                            node.type === 'tooltip' && (node.stateKey ?? node.key) === item.key,
                    );
                setHover(item ? [...(marker?.tooltipKeys ?? []), item.key] : []);
            });
        },
        [nodes, setHover],
    );
    const onPointerLeave = useCallback(() => {
        sequence.current += 1;
        setHover([]);
    }, [setHover]);
    const onPointerUp = useCallback(
        (event: PointerEvent, root: View | null) => {
            if (!root) return;
            const snapshot = current.current
                .filter((item) => item.trigger === 'click')
                .map((item) => ({
                    item,
                    open: item.open ?? states.current.get(item.key) ?? item.defaultOpen,
                }));
            const { clientX, clientY } = event.nativeEvent;
            root.measureInWindow((left, top) => {
                const x = clientX - left;
                const y = clientY - top;
                const selected = [...snapshot]
                    .reverse()
                    .find(
                        ({ item }) => !item.disabled && item.bounds && contains(item.bounds, x, y),
                    );
                for (const entry of snapshot) {
                    if (entry !== selected && entry.open) request(entry.item.key, false);
                }
                if (selected) request(selected.item.key, !selected.open);
            });
        },
        [request],
    );
    const dismiss = useCallback(() => {
        const open = current.current.filter(
            (item) =>
                !item.disabled && (item.open ?? states.current.get(item.key) ?? item.defaultOpen),
        );
        for (const item of open) request(item.key, false);
        return open.length > 0;
    }, [request]);
    useEffect(() => {
        if (Platform.OS !== 'web' || escapeHandledElsewhere) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && dismiss()) {
                event.preventDefault();
                event.stopPropagation();
            } else if (
                (event.key === 'Enter' || event.key === ' ') &&
                !event.repeat &&
                keyboardTrigger.current
            ) {
                const item = current.current.find((entry) => entry.key === keyboardTrigger.current);
                const open =
                    item && (item.open ?? states.current.get(item.key) ?? item.defaultOpen);
                if (item?.trigger === 'click' && !item.disabled) request(item.key, !open);
            }
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
    }, [dismiss, escapeHandledElsewhere, request]);
    useEffect(() => {
        const keys = new Set(tooltips.map((item) => item.key));
        for (const key of states.current.keys()) {
            if (!keys.has(key)) states.current.delete(key);
        }
        for (const key of timers.current.keys()) {
            if (!keys.has(key)) clearTimer(key);
        }
        for (const key of hover.current) {
            if (!keys.has(key)) hover.current.delete(key);
        }
        for (const key of focus.current) {
            if (!keys.has(key)) focus.current.delete(key);
        }
    }, [tooltips, clearTimer]);
    useEffect(
        () => () => {
            for (const timer of timers.current.values()) clearTimeout(timer);
        },
        [],
    );

    return {
        visible: tooltips.filter(
            (item) =>
                item.bounds &&
                !item.disabled &&
                (item.open ?? states.current.get(item.key) ?? item.defaultOpen),
        ),
        hint,
        setFocus,
        onPointerMove,
        onPointerLeave,
        onPointerUp,
        dismiss,
    };
}

export function NativeTooltipOverlay({
    tooltip,
    canvasWidth,
    canvasHeight,
    backgroundColor,
    color,
}: {
    tooltip: NativeTooltip;
    canvasWidth: number;
    canvasHeight: number;
    backgroundColor: string;
    color: string;
}) {
    const [size, setSize] = useState({ width: 0, height: 0 });
    if (!tooltip.bounds || canvasWidth <= 0 || canvasHeight <= 0) return null;
    const { x, y } = popupPosition(
        tooltip.bounds,
        size.width,
        size.height,
        canvasWidth,
        canvasHeight,
        tooltip.placement,
    );
    return (
        <View
            pointerEvents="none"
            role="tooltip"
            onLayout={(event) => {
                const { width, height } = event.nativeEvent.layout;
                setSize((previous) =>
                    previous.width === width && previous.height === height
                        ? previous
                        : { width, height },
                );
            }}
            style={{
                position: 'absolute',
                zIndex: 5,
                left: x,
                top: y,
                maxWidth: Math.min(240, canvasWidth),
                maxHeight: canvasHeight,
                paddingHorizontal: 8,
                paddingVertical: 8,
                backgroundColor,
                borderRadius: 6,
                overflow: 'hidden',
                opacity: size.width > 0 && size.height > 0 ? 1 : 0,
            }}
        >
            <Text style={{ color, fontSize: 14, lineHeight: 18 }}>{tooltip.text}</Text>
        </View>
    );
}
