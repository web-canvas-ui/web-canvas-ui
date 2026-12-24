import { computed, type ComputedRef, type VNodeChild } from 'vue';
import type { ComponentKind, VNode } from '../types';
import type { VueUiComponent } from './components';
import { compileVueChildren } from './compile';

export interface CanvasSceneNode {
    type: ComponentKind | object;
    key?: PropertyKey | null;
    props?: object | null;
    children?: CanvasSceneChild | (() => CanvasSceneChild) | { default: () => CanvasSceneChild };
}

export type CanvasSceneChild = VNodeChild | CanvasSceneNode | CanvasSceneChild[];
export type CanvasSceneRender = () => CanvasSceneChild;

type RawCanvasSceneNode = Omit<CanvasSceneNode, 'type'> & { type: ComponentKind };

function isRawCanvasNode(value: unknown): value is RawCanvasSceneNode {
    return (
        typeof value === 'object' &&
        value !== null &&
        (!('__v_isVNode' in value) || (value as { __v_isVNode?: unknown }).__v_isVNode !== true) &&
        typeof (value as { type?: unknown }).type === 'string'
    );
}

function rawChildren(node: CanvasSceneNode): unknown {
    const children = node.children;
    if (typeof children === 'function') return children();
    if (children && typeof children === 'object' && 'default' in children) {
        const slot = children.default;
        if (typeof slot === 'function') return slot();
    }
    return children ?? [];
}

function compileSceneChild(child: unknown): VNode[] {
    if (Array.isArray(child)) return child.flatMap(compileSceneChild);
    if (!isRawCanvasNode(child)) return compileVueChildren(child);
    return [
        {
            type: child.type,
            key: child.key == null ? null : String(child.key),
            props: { ...(child.props ?? {}) },
            children: compileSceneChild(rawChildren(child)),
        },
    ];
}

export function canvasH<Props>(
    component: VueUiComponent<Props>,
    props?: (Props & { key?: PropertyKey }) | null,
    children?: CanvasSceneChild | (() => CanvasSceneChild),
): CanvasSceneNode {
    return {
        type: component,
        key: props?.key ?? null,
        props: props ?? null,
        children:
            typeof children === 'function'
                ? { default: children }
                : children == null || Array.isArray(children) || typeof children === 'string'
                  ? children
                  : [children],
    };
}

export function defineCanvasScene(render: CanvasSceneRender): ComputedRef<VNode[]> {
    return computed(() => compileSceneChild(render()));
}
