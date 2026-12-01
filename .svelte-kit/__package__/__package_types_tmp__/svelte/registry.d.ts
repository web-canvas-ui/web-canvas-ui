import type { ComponentKind, VNode } from '../types';
export declare const canvasScopeKey: unique symbol;
interface Entry {
    kind: ComponentKind;
    key: string | null;
    props: Record<string, unknown>;
    children?: NodeScope;
}
export interface NodeScope {
    entries: Map<object, Entry>;
    changed: () => void;
    textOnly?: boolean;
}
export interface NodeRegistration {
    update(props: Record<string, unknown>): void;
    dispose(): void;
}
export declare function createRootScope(changed: () => void): NodeScope;
export declare function createChildScope(parent: NodeScope): NodeScope;
export declare function createDeferredChildScope(parent: NodeScope): NodeScope;
export declare function createTextOnlyScope(): NodeScope;
export declare function registerNode(scope: NodeScope, kind: ComponentKind, props: Record<string, unknown>, children?: NodeScope, notify?: () => void): NodeRegistration;
export declare function buildTree(scope: NodeScope): VNode[];
export {};
