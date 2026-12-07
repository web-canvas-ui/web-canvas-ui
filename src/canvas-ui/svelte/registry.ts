import type { ComponentKind, VNode } from '../types';

export const canvasScopeKey = Symbol('canvas-ui-svelte-scope');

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
    return { entries: new Map(), changed };
}

export function createChildScope(parent: NodeScope): NodeScope {
    return { entries: new Map(), changed: parent.changed, textOnly: parent.textOnly };
}

export function createDeferredChildScope(parent: NodeScope): NodeScope {
    let pending = false;
    return {
        entries: new Map(),
        textOnly: parent.textOnly,
        changed: () => {
            if (pending) return;
            pending = true;
            queueMicrotask(() => {
                pending = false;
                parent.changed();
            });
        },
    };
}

export function createTextOnlyScope(): NodeScope {
    return { entries: new Map(), changed: () => {}, textOnly: true };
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
    const entry: Entry = { kind, key: initial.key, props: initial.props, children };
    scope.entries.set(token, entry);
    notify();
    return {
        update(nextProps) {
            validateLeafProps(kind, nextProps, children !== undefined);
            const next = nodeProps(nextProps);
            entry.key = next.key;
            entry.props = next.props;
            notify();
        },
        dispose() {
            if (scope.entries.delete(token)) notify();
        },
    };
}

export function buildTree(scope: NodeScope): VNode[] {
    return [...scope.entries.values()].map((entry) => ({
        type: entry.kind,
        key: entry.key,
        props: entry.props,
        children: entry.children ? buildTree(entry.children) : [],
    }));
}
import { isButtonKind } from '../components/shared';
