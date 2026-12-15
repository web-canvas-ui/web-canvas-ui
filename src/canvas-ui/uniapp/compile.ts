import { computed, type ComputedRef, type VNode as VueVNode } from 'vue';
import { compileVueChildren as compileSharedVueChildren } from '../vue/compile';
import type { VNode } from '../types';

const compiledNodes = new WeakMap<VueVNode, ComputedRef<VNode[]>>();

function isVueVNode(value: unknown): value is VueVNode {
    if (!value || typeof value !== 'object') return false;
    const vnode = value as Record<string, unknown>;
    if (vnode.__v_isVNode === true) return true;
    return (
        Object.hasOwn(vnode, 'type') &&
        (Object.hasOwn(vnode, 'props') ||
            Object.hasOwn(vnode, 'key') ||
            Object.hasOwn(vnode, 'children'))
    );
}

export function compileVueChildren(children: unknown): VNode[] {
    if (!Array.isArray(children)) return compileSharedVueChildren(children);
    return children.flatMap((child) => {
        if (Array.isArray(child)) return compileVueChildren(child);
        if (!isVueVNode(child)) return compileSharedVueChildren(child);
        let cached = compiledNodes.get(child);
        if (!cached) {
            cached = computed(() => compileSharedVueChildren([child]));
            compiledNodes.set(child, cached);
        }
        return cached.value;
    });
}
