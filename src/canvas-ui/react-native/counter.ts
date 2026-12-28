import {
    createCounterChildren,
    normalizedCounterValue,
    stepNumber,
    validateCounterProps,
} from '../components/Counter';
import { number } from '../components/draw-utils';
import type { NativeCanvasNode } from './scene';

export interface NativeCounterState {
    value: number;
}

export function resolveNativeCounter(
    node: NativeCanvasNode,
    previous?: NativeCounterState,
): NativeCounterState {
    const props = node.props;
    validateCounterProps(props);
    return {
        value: normalizedCounterValue(
            props.value ?? previous?.value ?? props.defaultValue ?? 0,
            props,
        ),
    };
}

export function reconcileNativeCounter(
    nodes: NativeCanvasNode[],
    previous: ReadonlyMap<string, NativeCounterState>,
): ReadonlyMap<string, NativeCounterState> {
    const next = new Map<string, NativeCounterState>();
    let changed = false;
    for (const node of nodes) {
        if (node.type !== 'counter') continue;
        const key = node.stateKey ?? node.key;
        const old = previous.get(key);
        const value = resolveNativeCounter(node, old);
        next.set(key, value);
        if (!old || old.value !== value.value) changed = true;
    }
    return changed || next.size !== previous.size ? next : previous;
}

export function expandNativeCounter(
    nodes: NativeCanvasNode[],
    states: ReadonlyMap<string, NativeCounterState>,
    update: (key: string, value: NativeCounterState) => void,
): NativeCanvasNode[] {
    return nodes.flatMap((node) => {
        if (node.type !== 'counter') return [node];
        const props = node.props;
        validateCounterProps(props);
        const key = node.stateKey ?? node.key;
        const value = resolveNativeCounter(node, states.get(key)).value;
        const children = createCounterChildren(props, value, (direction) => {
            if (props.disabled === true) return;
            const next = normalizedCounterValue(
                stepNumber(value, props.step ?? 1, direction, props.min, props.max),
                props,
            );
            if (next === value) return;
            if (props.value === undefined) update(key, { value: next });
            props.onChange?.(next);
        });
        return children.map((child) => {
            if (child.type !== 'button' && child.type !== 'text') {
                throw new Error(`Unsupported Counter child "${child.type}".`);
            }
            return {
                type: child.type,
                key: JSON.stringify([key, child.key]),
                tooltipKeys: node.tooltipKeys,
                popoverKeys: node.popoverKeys,
                clip: node.clip,
                hidden: node.hidden === true || props.visible === false,
                props: {
                    _nativeEventTarget: node.props._nativeEventTarget,
                    _nativeEventOrigin: { x: number(props.x, 0), y: number(props.y, 0) },
                    ...child.props,
                    x: number(props.x, 0) + number(child.props.x, 0),
                    y: number(props.y, 0) + number(child.props.y, 0),
                },
            };
        });
    });
}
