import {
    createPaginationChildren,
    pageCount,
    validatePaginationProps,
} from '../components/Pagination';
import { number } from '../components/draw-utils';
import type { NativeCanvasNode } from './scene';

export interface NativePaginationState {
    current: number;
    pageSize: number;
}

export function resolveNativePagination(
    node: NativeCanvasNode,
    previous?: NativePaginationState,
): NativePaginationState {
    const props = node.props;
    validatePaginationProps(props);
    const pageSize = props.pageSize ?? previous?.pageSize ?? props.defaultPageSize ?? 10;
    return {
        current: Math.min(
            pageCount(props.total, pageSize),
            props.current ?? previous?.current ?? props.defaultCurrent ?? 1,
        ),
        pageSize,
    };
}

export function reconcileNativePagination(
    nodes: NativeCanvasNode[],
    previous: ReadonlyMap<string, NativePaginationState>,
): ReadonlyMap<string, NativePaginationState> {
    const next = new Map<string, NativePaginationState>();
    let changed = false;
    for (const node of nodes) {
        if (node.type !== 'pagination') continue;
        const key = node.stateKey ?? node.key;
        const old = previous.get(key);
        const value = resolveNativePagination(node, old);
        next.set(key, value);
        if (!old || old.current !== value.current || old.pageSize !== value.pageSize)
            changed = true;
    }
    return changed || next.size !== previous.size ? next : previous;
}

export function expandNativePagination(
    nodes: NativeCanvasNode[],
    states: ReadonlyMap<string, NativePaginationState>,
    update: (key: string, value: NativePaginationState) => void,
): NativeCanvasNode[] {
    return nodes.flatMap((node) => {
        if (node.type !== 'pagination') return [node];
        const props = node.props;
        validatePaginationProps(props);
        const key = node.stateKey ?? node.key;
        const { current, pageSize } = resolveNativePagination(node, states.get(key));
        const children = createPaginationChildren(
            props,
            current,
            pageSize,
            (page) => {
                if (props.current === undefined) update(key, { current: page, pageSize });
                props.onChange?.(page, pageSize);
            },
            (size) => {
                if (props.current === undefined || props.pageSize === undefined) {
                    update(key, {
                        current: props.current === undefined ? 1 : current,
                        pageSize: props.pageSize === undefined ? size : pageSize,
                    });
                }
                props.onPageSizeChange?.(size);
                props.onChange?.(1, size);
            },
        );
        return children.map((child) => {
            if (child.type !== 'button' && child.type !== 'text' && child.type !== 'dropdown') {
                throw new Error(`Unsupported Pagination child "${child.type}".`);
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
