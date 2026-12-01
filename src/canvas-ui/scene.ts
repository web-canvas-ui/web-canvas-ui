import type { ComponentKind, VNode } from './types';

export class SceneNode {
    readonly children: SceneNode[] = [];
    parent: SceneNode | null = null;
    dirty = true;
    readonly type: ComponentKind | 'root';
    props: Record<string, unknown>;

    constructor(type: ComponentKind | 'root', props: Record<string, unknown> = {}) {
        this.type = type;
        this.props = props;
    }

    setProps(props: Record<string, unknown>): void {
        this.replaceProps({ ...this.props, ...props });
    }

    replaceProps(props: Record<string, unknown>): void {
        const keys = new Set([...Object.keys(this.props), ...Object.keys(props)]);
        let changed = false;
        for (const key of keys) {
            if (this.props[key] !== props[key]) {
                changed = true;
                break;
            }
        }
        if (changed) {
            this.props = props;
            this.markDirty();
        }
    }

    markDirty(): void {
        this.dirty = true;
        this.parent?.markDirty();
    }

    syncChildren(vnodes: VNode[], onRemove: (node: SceneNode) => void): void {
        const oldChildren = [...this.children];
        const used = new Set<SceneNode>();
        const virtualChildren = new Map<number, SceneNode>();
        if (vnodes.some((vnode) => typeof vnode.props._gridVirtualIndex === 'number')) {
            for (const child of oldChildren) {
                if (typeof child.props._gridVirtualIndex === 'number') {
                    virtualChildren.set(child.props._gridVirtualIndex, child);
                }
            }
        }
        const nextChildren = vnodes.map((vnode, index) => {
            const key = vnode.key === null ? null : `${vnode.type}:${vnode.key}`;
            const existing =
                key === null
                    ? typeof vnode.props._gridVirtualIndex === 'number'
                        ? virtualChildren.get(vnode.props._gridVirtualIndex)
                        : oldChildren[index]?.type === vnode.type &&
                            (oldChildren[index].props._gridVirtualIndex === undefined ||
                                oldChildren[index].props._gridVirtualIndex === index) &&
                            !used.has(oldChildren[index])
                          ? oldChildren[index]
                          : undefined
                    : oldChildren.find(
                          (child) =>
                              child.props._key === key &&
                              child.type === vnode.type &&
                              !used.has(child),
                      );
            const matched =
                existing?.type === vnode.type && !used.has(existing) ? existing : undefined;
            const node = matched ?? new SceneNode(vnode.type);
            if (matched) used.add(matched);
            else node.parent = this;

            const props: Record<string, unknown> = {
                ...vnode.props,
                _key: key,
                ...(vnode.key !== null ? { _rawKey: vnode.key } : {}),
            };
            if (vnode.type === 'inputNumber') {
                props.focused = matched?.props.focused ?? false;
                props.cursorPos = matched?.props.cursorPos ?? 0;
                props._scrollLeft = matched?.props._scrollLeft ?? 0;
                props._nativeCaret = matched?.props._nativeCaret;
                props._selectionActive = matched?.props._selectionActive ?? false;
            }
            if (
                vnode.type === 'input' ||
                vnode.type === 'datePicker' ||
                vnode.type === 'textarea' ||
                vnode.type === 'dropdown' ||
                vnode.type === 'slider'
            ) {
                if (props.value === undefined) {
                    props.value =
                        matched?.props.value ??
                        props.defaultValue ??
                        (vnode.type === 'slider' ? (props.min ?? 0) : '');
                }
                if (
                    vnode.type === 'input' ||
                    vnode.type === 'datePicker' ||
                    vnode.type === 'textarea'
                ) {
                    props.focused = matched?.props.focused ?? false;
                    props.cursorPos = matched?.props.cursorPos ?? String(props.value).length;
                    if (vnode.type === 'input') {
                        props._scrollLeft = matched?.props._scrollLeft ?? 0;
                    }
                    if (vnode.type === 'input' || vnode.type === 'textarea') {
                        props._nativeCaret = matched?.props._nativeCaret;
                        props._selectionActive = matched?.props._selectionActive ?? false;
                    }
                }
                if (vnode.type === 'dropdown') {
                    props.open = matched?.props.open ?? false;
                    props._search = matched?.props._search ?? '';
                    props._optionScroll = matched?.props._optionScroll ?? 0;
                    props._activeOption = matched?.props._activeOption ?? -1;
                }
            }
            if (vnode.type === 'switch') {
                props.checked =
                    props.checked ?? matched?.props.checked ?? props.defaultChecked ?? false;
            }
            if (vnode.type === 'radio' || vnode.type === 'checkbox') {
                props.value =
                    props.value ??
                    matched?.props.value ??
                    props.defaultValue ??
                    (vnode.type === 'checkbox' ? [] : '');
            }
            if (vnode.type === 'upload') {
                props._controlledValue = vnode.props.value !== undefined;
                props.value = props.value ?? matched?.props.value ?? props.defaultValue ?? [];
                props._uploadError =
                    matched?.props._formResetVersion === props._formResetVersion
                        ? matched?.props._uploadError
                        : undefined;
            }
            node.replaceProps(props);
            node.syncChildren(vnode.children, onRemove);
            return node;
        });

        for (const old of oldChildren) {
            if (!used.has(old) && !nextChildren.includes(old)) {
                onRemove(old);
                old.parent = null;
            }
        }
        const orderChanged =
            nextChildren.length !== this.children.length ||
            nextChildren.some((node, index) => this.children[index] !== node);
        if (orderChanged) {
            this.children.splice(0, this.children.length, ...nextChildren);
            this.markDirty();
        }
    }

    traverse(visitor: (node: SceneNode) => void): void {
        visitor(this);
        this.children.forEach((child) => child.traverse(visitor));
    }
}

export function descriptorKey(vnode: VNode, index: number, parentPath: string): string {
    const originalIndex = vnode.props._gridVirtualIndex;
    return vnode.key === null
        ? `${parentPath}/i${typeof originalIndex === 'number' ? originalIndex : index}`
        : `${parentPath}/k${vnode.key}`;
}
