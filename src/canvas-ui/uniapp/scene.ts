import { computed, type ComputedRef, type VNodeChild } from 'vue';
import type { VNode } from '../types';
import type { VueUiComponent } from '../vue/components';
import { compileVueChildren } from './compile';

export interface CanvasSceneNode {
    type: object;
    key: PropertyKey | null;
    props: object | null;
    children: unknown;
}

export type CanvasSceneChild = VNodeChild | CanvasSceneNode | CanvasSceneChild[];
export type CanvasSceneRender = () => CanvasSceneChild;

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
    return computed(() => compileVueChildren(render()));
}
