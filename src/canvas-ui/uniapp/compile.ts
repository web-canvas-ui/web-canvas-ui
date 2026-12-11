import { computed, isVNode, type ComputedRef, type VNode as VueVNode } from 'vue';
import { compileVueChildren as compileSharedVueChildren } from '../vue/compile';
import type { VNode } from '../types';

const compiledNodes = new WeakMap<VueVNode, ComputedRef<VNode[]>>();

export function compileVueChildren(children: unknown): VNode[] {
    if (!Array.isArray(children)) return compileSharedVueChildren(children);
    return children.flatMap((child) => {
        if (Array.isArray(child)) return compileVueChildren(child);
        if (!isVNode(child)) return compileSharedVueChildren(child);
        let cached = compiledNodes.get(child);
        if (!cached) {
            cached = computed(() => compileSharedVueChildren([child]));
            compiledNodes.set(child, cached);
        }
        return cached.value;
    });
}
