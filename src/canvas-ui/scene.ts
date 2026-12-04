import type { ComponentKind, VNode } from './types';

const PAINT_ONLY_PROPS = new Set([
    'color',
    'backgroundColor',
    'fontColor',
    'borderColor',
    'pressed',
]);
const HIT_GEOMETRY_PROPS = new Set(['x', 'y', 'rotation', 'scaleX', 'scaleY', 'width', 'height']);

export class SceneNode {
    readonly children: SceneNode[] = [];
    parent: SceneNode | null = null;
    dirty = true;
    revision = 0;
    hitRevision = 0;
    structureRevision = 0;
    hitNeedsRebuild = true;
    hitChanges: Set<SceneNode> | null = null;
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
        let hitChanged = false;
        let geometryOnly = true;
        for (const key of keys) {
            if (this.props[key] !== props[key]) {
                changed = true;
                if (!PAINT_ONLY_PROPS.has(key)) hitChanged = true;
                if (!PAINT_ONLY_PROPS.has(key) && !HIT_GEOMETRY_PROPS.has(key))
                    geometryOnly = false;
            }
        }
        if (changed) {
            this.props = props;
            if (hitChanged)
                this.markHitDirty(
                    this,
                    geometryOnly && this.children.length === 0 && this.parent?.type !== 'collapse',
                );
            else this.markPaintDirty();
        }
    }

    markDirty(): void {
        this.markHitDirty(this, false);
    }

    private markHitDirty(origin: SceneNode, geometryOnly: boolean): void {
        this.dirty = true;
        this.revision++;
        this.hitRevision++;
        if (this.parent) this.parent.markHitDirty(origin, geometryOnly);
        else if (geometryOnly && !this.hitNeedsRebuild) {
            if (!this.hitChanges) this.hitChanges = new Set();
            this.hitChanges.add(origin);
        } else {
            this.hitNeedsRebuild = true;
            this.hitChanges?.clear();
        }
    }

    markPaintDirty(): void {
        this.dirty = true;
        this.revision++;
        this.parent?.markPaintDirty();
    }

    private markStructureChanged(): void {
        this.structureRevision++;
        this.parent?.markStructureChanged();
    }

    syncChildren(vnodes: VNode[], onRemove: (node: SceneNode) => void): void {
        const oldChildren = [...this.children];
        const used = new Set<SceneNode>();
        const virtualChildren = new Map<number, SceneNode>();
        const keyedChildren = new Map<string, { nodes: SceneNode[]; next: number }>();
        if (vnodes.some((vnode) => vnode.key !== null)) {
            for (const child of oldChildren) {
                if (typeof child.props._key !== 'string') continue;
                const key = `${child.type}:${child.props._key}`;
                let bucket = keyedChildren.get(key);
                if (!bucket) {
                    bucket = { nodes: [], next: 0 };
                    keyedChildren.set(key, bucket);
                }
                bucket.nodes.push(child);
            }
        }
        if (vnodes.some((vnode) => typeof vnode.props._gridVirtualIndex === 'number')) {
            for (const child of oldChildren) {
                if (typeof child.props._gridVirtualIndex === 'number') {
                    virtualChildren.set(child.props._gridVirtualIndex, child);
                }
            }
        }
        const nextChildren = vnodes.map((vnode, index) => {
            const key = vnode.key === null ? null : `${vnode.type}:${vnode.key}`;
            const bucket = key === null ? undefined : keyedChildren.get(`${vnode.type}:${key}`);
            while (
                bucket &&
                bucket.next < bucket.nodes.length &&
                used.has(bucket.nodes[bucket.next])
            )
                bucket.next++;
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
                    : bucket?.nodes[bucket.next++];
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
                    props._hoverOption = matched?.props._hoverOption ?? -1;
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
            if (!used.has(old)) {
                onRemove(old);
                old.parent = null;
            }
        }
        const orderChanged =
            nextChildren.length !== this.children.length ||
            nextChildren.some((node, index) => this.children[index] !== node);
        if (orderChanged) {
            this.children.splice(0, this.children.length, ...nextChildren);
            this.markStructureChanged();
            this.markDirty();
        }
    }

    traverse(visitor: (node: SceneNode) => void): void {
        visitor(this);
        this.children.forEach((child) => child.traverse(visitor));
    }
}

interface SceneTypeIndex {
    revision: number;
    all: SceneNode[];
    byType: Map<SceneNode['type'], SceneNode[]>;
    combined: Map<string, SceneNode[]>;
    order: Map<SceneNode, number>;
}

const typeIndexes = new WeakMap<SceneNode, SceneTypeIndex>();

function sceneTypeIndex(root: SceneNode): SceneTypeIndex {
    const cached = typeIndexes.get(root);
    if (cached?.revision === root.structureRevision) return cached;
    const result: SceneTypeIndex = {
        revision: root.structureRevision,
        all: [],
        byType: new Map(),
        combined: new Map(),
        order: new Map(),
    };
    root.traverse((node) => {
        result.order.set(node, result.all.length);
        result.all.push(node);
        const nodes = result.byType.get(node.type);
        if (nodes) nodes.push(node);
        else result.byType.set(node.type, [node]);
    });
    typeIndexes.set(root, result);
    return result;
}

export function sceneNodesInOrder(root: SceneNode): readonly SceneNode[] {
    return sceneTypeIndex(root).all;
}

export function sceneNodesByType(root: SceneNode, ...types: ComponentKind[]): readonly SceneNode[] {
    const index = sceneTypeIndex(root);
    if (types.length === 1) return index.byType.get(types[0]) ?? [];
    const key = [...new Set(types)].sort().join(',');
    const cached = index.combined.get(key);
    if (cached) return cached;
    const nodes = [...new Set(types)].flatMap((type) => index.byType.get(type) ?? []);
    nodes.sort((a, b) => (index.order.get(a) ?? 0) - (index.order.get(b) ?? 0));
    index.combined.set(key, nodes);
    return nodes;
}

export function descriptorKey(vnode: VNode, index: number, parentPath: string): string {
    const originalIndex = vnode.props._gridVirtualIndex;
    return vnode.key === null
        ? `${parentPath}/i${typeof originalIndex === 'number' ? originalIndex : index}`
        : `${parentPath}/k${vnode.key}`;
}
