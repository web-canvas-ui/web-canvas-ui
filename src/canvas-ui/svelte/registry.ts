import type { ComponentKind, VNode } from '../types';

export const canvasScopeKey = Symbol('canvas-ui-svelte-scope');

interface Entry {
    kind: ComponentKind;
    key: string | null;
    props: Record<string, unknown>;
    children?: NodeScope;
    cachedNode?: VNode;
}

export interface NodeScope {
    entries: Map<object, Entry>;
    changed: () => void;
    invalidate: () => void;
    cachedTree?: VNode[];
    textOnly?: boolean;
}

export interface NodeRegistration {
    update(props: Record<string, unknown>): void;
    dispose(): void;
}

function nodeProps(props: Record<string, unknown>): {
    key: string | null;
    props: Record<string, unknown>;
} {
    const next = { ...props };
    const key = next.key;
    delete next.key;
    delete next.children;
    return {
        key: typeof key === 'string' || typeof key === 'number' ? String(key) : null,
        props: next,
    };
}

export function createRootScope(changed: () => void): NodeScope {
    const scope: NodeScope = {
        entries: new Map(),
        changed,
        invalidate: () => {
            scope.cachedTree = undefined;
        },
    };
    return scope;
}

export function createBatchedRootScope(changed: () => void): NodeScope {
    let pending = false;
    return createRootScope(() => {
        if (pending) return;
        pending = true;
        queueMicrotask(() => {
            pending = false;
            changed();
        });
    });
}

export function createChildScope(parent: NodeScope): NodeScope {
    const scope: NodeScope = {
        entries: new Map(),
        changed: parent.changed,
        invalidate: () => {
            scope.cachedTree = undefined;
            parent.invalidate();
        },
        textOnly: parent.textOnly,
    };
    return scope;
}

export function createDeferredChildScope(parent: NodeScope): NodeScope {
    let pending = false;
    const scope = createChildScope(parent);
    scope.changed = () => {
        if (pending) return;
        pending = true;
        queueMicrotask(() => {
            pending = false;
            parent.changed();
        });
    };
    return scope;
}

export function createTextOnlyScope(): NodeScope {
    const scope = createRootScope(() => {});
    scope.textOnly = true;
    return scope;
}

function validateLeafProps(
    kind: ComponentKind,
    props: Record<string, unknown>,
    hasChildren: boolean,
): void {
    if (!hasChildren && !isButtonKind(kind) && props.children != null) {
        const name = kind[0].toUpperCase() + kind.slice(1);
        throw new Error(
            `<${name}> does not accept children.${kind === 'text' ? ' Use the text prop instead.' : ''}`,
        );
    }
}

export function registerNode(
    scope: NodeScope,
    kind: ComponentKind,
    props: Record<string, unknown>,
    children?: NodeScope,
    notify: () => void = scope.changed,
): NodeRegistration {
    if (scope.textOnly) {
        throw new Error(
            '<Button> accepts only text children; components and elements are not supported.',
        );
    }
    validateLeafProps(kind, props, children !== undefined);
    const token = {};
    const initial = nodeProps(props);
    const entry: Entry = {
        kind,
        key: initial.key,
        props: initial.props,
        children,
    };
    scope.entries.set(token, entry);
    scope.invalidate();
    notify();
    return {
        update(nextProps) {
            validateLeafProps(kind, nextProps, children !== undefined);
            const next = nodeProps(nextProps);
            entry.key = next.key;
            entry.props = next.props;
            entry.cachedNode = undefined;
            scope.invalidate();
            notify();
        },
        dispose() {
            if (scope.entries.delete(token)) {
                scope.invalidate();
                notify();
            }
        },
    };
}

let nextGridCacheToken = 1;

export function buildTree(scope: NodeScope): VNode[] {
    if (scope.cachedTree) return scope.cachedTree;
    scope.cachedTree = [...scope.entries.values()].map((entry) => {
        const children = entry.children
            ? buildTree(entry.children)
            : (entry.cachedNode?.children ?? []);
        if (entry.cachedNode && entry.cachedNode.children === children) return entry.cachedNode;
        const props =
            entry.kind === 'grid' && entry.props.virtual === true
                ? { ...entry.props, _gridCacheToken: nextGridCacheToken++ }
                : entry.props;
        return (entry.cachedNode = {
            type: entry.kind,
            key: entry.key,
            props,
            children,
        });
    });
    return scope.cachedTree;
}
import { isButtonKind } from '../components/shared';
