import { isVNode, type VNode as VueVNode } from 'vue';
import { compileVueChildren as compileSharedVueChildren } from '../vue/compile';
import type { VNode } from '../types';

const compiledNodes = new WeakMap<object, VNode[]>();

function attachVirtualGridToken(node: VNode, source: VueVNode): void {
    if (node.type === 'grid' && node.props.virtual === true && !('_gridCacheToken' in node.props))
        node.props._gridCacheToken = source;
    node.children.forEach((child, index) => {
        const childSources = Array.isArray(source.children) ? source.children : [];
        const childSource = childSources[index];
        if (isVNode(childSource)) attachVirtualGridToken(child, childSource);
    });
}

export function compileVueChildren(children: unknown): VNode[] {
    if (!Array.isArray(children)) return compileSharedVueChildren(children);
    return children.flatMap((child) => {
        if (Array.isArray(child)) return compileVueChildren(child);
        if (!isVNode(child)) return compileSharedVueChildren(child);
        const cached = compiledNodes.get(child as VueVNode);
        if (cached) return cached;
        const compiled = compileSharedVueChildren([child]);
        if (compiled[0]) attachVirtualGridToken(compiled[0], child as VueVNode);
        compiledNodes.set(child as VueVNode, compiled);
        return compiled;
    });
}
