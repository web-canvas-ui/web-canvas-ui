import type { ComponentKind, VNode } from './types';
export declare class SceneNode {
    readonly children: SceneNode[];
    parent: SceneNode | null;
    dirty: boolean;
    readonly type: ComponentKind | 'root';
    props: Record<string, unknown>;
    constructor(type: ComponentKind | 'root', props?: Record<string, unknown>);
    setProps(props: Record<string, unknown>): void;
    replaceProps(props: Record<string, unknown>): void;
    markDirty(): void;
    syncChildren(vnodes: VNode[], onRemove: (node: SceneNode) => void): void;
    traverse(visitor: (node: SceneNode) => void): void;
}
export declare function descriptorKey(vnode: VNode, index: number, parentPath: string): string;
