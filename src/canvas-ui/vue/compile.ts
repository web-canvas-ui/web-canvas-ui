import { Comment, Fragment, Text as VueText, isVNode, type VNode as VueVNode } from 'vue';
import type { ComponentKind, VNode } from '../types';
import { vueKindSymbol } from './components';

function childrenOf(node: VueVNode): unknown[] {
    if (Array.isArray(node.children)) return node.children;
    if (typeof node.children === 'string' || typeof node.children === 'number') {
        return [node.children];
    }
    if (node.children && typeof node.children === 'object' && 'default' in node.children) {
        const defaultSlot = node.children.default;
        if (typeof defaultSlot === 'function') {
            const result: unknown = defaultSlot();
            return Array.isArray(result) ? result : [result];
        }
    }
    return [];
}

function validateLeafChildren(kind: ComponentKind, children: unknown[]): void {
    for (const child of children) {
        if (child === null || child === undefined || typeof child === 'boolean') continue;
        if (Array.isArray(child)) {
            validateLeafChildren(kind, child);
            continue;
        }
        if (isVNode(child) && child.type === Comment) continue;
        if (isVNode(child) && child.type === Fragment) {
            validateLeafChildren(kind, childrenOf(child));
            continue;
        }
        const text =
            typeof child === 'string' || typeof child === 'number'
                ? String(child)
                : isVNode(child) && child.type === VueText
                  ? String(child.children ?? '')
                  : null;
        if (text !== null && (kind === 'button' || text.trim() === '')) continue;
        throw new Error(
            kind === 'button'
                ? '<Button> accepts only text children; components and elements are not supported.'
                : `<${kind}> does not accept children.${kind === 'text' ? ' Use the text prop instead.' : ''}`,
        );
    }
}

function textContent(children: unknown[]): string {
    return children
        .map((child) => {
            if (typeof child === 'string' || typeof child === 'number') return String(child);
            if (Array.isArray(child)) return textContent(child);
            if (!isVNode(child)) return '';
            if (child.type === VueText) return String(child.children ?? '');
            if (child.type === Fragment) return textContent(childrenOf(child));
            return '';
        })
        .join('');
}

function compileChild(child: unknown, path: string): VNode[] {
    if (
        child === null ||
        child === undefined ||
        typeof child === 'boolean' ||
        typeof child === 'string' ||
        typeof child === 'number'
    )
        return [];
    if (Array.isArray(child)) {
        return child.flatMap((item, index) => compileChild(item, `${path}.${index}`));
    }
    if (!isVNode(child)) {
        throw new Error(
            `Unsupported child inside <Canvas> at ${path}. Use Vue Canvas UI components.`,
        );
    }
    if (child.type === Comment || child.type === VueText) return [];
    if (child.type === Fragment) {
        return childrenOf(child).flatMap((item, index) => compileChild(item, `${path}.${index}`));
    }

    const kind = (child.type as { [vueKindSymbol]?: ComponentKind })[vueKindSymbol];
    if (!kind) {
        throw new Error(
            `Unsupported component inside <Canvas> at ${path}. Use Vue Canvas UI components.`,
        );
    }

    const props = { ...(child.props ?? {}) } as Record<string, unknown>;
    const key = child.key === null ? null : String(child.key);
    delete props.key;
    const children = childrenOf(child);

    const hasChildren =
        kind === 'group' ||
        kind === 'form' ||
        kind === 'formItem' ||
        kind === 'grid' ||
        kind === 'gridItem' ||
        kind === 'dialog' ||
        kind === 'tabs' ||
        kind === 'tabItem' ||
        kind === 'collapse' ||
        kind === 'collapseItem' ||
        kind === 'carousel' ||
        kind === 'carouselItem';
    if (!hasChildren) {
        validateLeafChildren(kind, children);
        if (props.children !== undefined) {
            validateLeafChildren(kind, [props.children]);
            if (kind === 'button' && children.length === 0) children.push(props.children);
        }
        if (
            child.children &&
            typeof child.children === 'object' &&
            !Array.isArray(child.children)
        ) {
            for (const [name, slot] of Object.entries(child.children)) {
                if (name !== 'default' && typeof slot === 'function') {
                    validateLeafChildren(kind, [slot]);
                }
            }
        }
        delete props.children;
    }
    if (kind === 'button' && props.text === undefined) {
        props.text = textContent(children);
    }

    return [
        {
            type: kind,
            key,
            props,
            children: hasChildren
                ? children.flatMap((item, index) => compileChild(item, `${path}.${index}`))
                : [],
        },
    ];
}

export function compileVueChildren(children: unknown): VNode[] {
    return compileChild(children, 'canvas');
}
