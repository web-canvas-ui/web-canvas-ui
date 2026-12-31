import type { ComponentKind, VNode } from './types';
import {
    isSliderKind,
    isSwitchKind,
    isRadioKind,
    isCheckboxKind,
    isInputKind,
} from './components/shared';

const PAINT_ONLY_PROPS = new Set([
    '_characterTime',
    '_characterAnimationTime',
    'color',
    'backgroundColor',
    'text',
    'fontColor',
    'borderColor',
    'pressed',
    '_glassPosition',
    '_glassVelocity',
    '_glassDragPosition',
    '_hoverProgress',
    '_hoverVelocity',
    '_glassHoverIndex',
    '_dragging',
    '_dragProgress',
    '_scrollbarDragProgress',
    '_dragVelocity',
    'checked',
    'ariaLabel',
]);
const HIT_GEOMETRY_PROPS = new Set([
    'x',
    'y',
    'rotation',
    'scaleX',
    'scaleY',
    'width',
    'height',
    '_textWidth',
    '_textHeight',
]);

const TEXT_CONTROL_PAINT_PROPS = new Set([
    'value',
    'placeholder',
    'focused',
    'cursorPos',
    '_selectionActive',
    '_selectionEnd',
    '_nativeCaret',
    '_nativeEmailCaret',
    '_scrollLeft',
    '_scrollTop',
    '_scrollHeight',
    '_scrollClientHeight',
    '_scrollClientWidth',
    '_textareaLayout',
    '_numberValue',
    '_numberInvalid',
]);

function choiceOptionEqual(item: unknown, next: unknown, compareIcon: boolean): boolean {
    if (
        typeof item !== 'object' ||
        item === null ||
        typeof next !== 'object' ||
        next === null ||
        !('label' in item) ||
        !('value' in item) ||
        !('label' in next) ||
        !('value' in next)
    )
        return false;
    return (
        item.label === next.label &&
        item.value === next.value &&
        (!compareIcon ||
            ('icon' in item ? item.icon : undefined) ===
                ('icon' in next ? next.icon : undefined)) &&
        ('disabled' in item ? item.disabled : undefined) ===
            ('disabled' in next ? next.disabled : undefined)
    );
}

function sameChoiceArray(
    key: string,
    before: unknown,
    after: unknown,
    compareIcon: boolean,
): boolean {
    if (
        (key !== 'value' && key !== 'defaultValue' && key !== 'options') ||
        !Array.isArray(before) ||
        !Array.isArray(after) ||
        before.length !== after.length
    )
        return false;
    return before.every(
        (item: unknown, index: number) =>
            item === after[index] ||
            (key === 'options' && choiceOptionEqual(item, after[index], compareIcon)),
    );
}

function sameArray(before: unknown, after: unknown): boolean {
    return (
        Array.isArray(before) &&
        Array.isArray(after) &&
        before.length === after.length &&
        before.every((item: unknown, index: number) => item === after[index])
    );
}

function sameTabItems(before: unknown, after: unknown): boolean {
    return (
        Array.isArray(before) &&
        Array.isArray(after) &&
        before.length === after.length &&
        before.every(
            (item: Record<string, unknown>, index: number) =>
                item.title === after[index]?.title &&
                item.icon === after[index]?.icon &&
                item.disabled === after[index]?.disabled &&
                item.selected === after[index]?.selected,
        )
    );
}

function isEventCallbackChange(key: string, before: unknown, after: unknown): boolean {
    if (!/^on[A-Z]/.test(key)) return false;
    return typeof before === 'function' && typeof after === 'function';
}

function sameGradient(before: unknown, after: unknown): boolean {
    if (
        typeof before !== 'object' ||
        before === null ||
        typeof after !== 'object' ||
        after === null ||
        !('type' in before) ||
        before.type !== 'linear' ||
        !('type' in after) ||
        after.type !== 'linear' ||
        !('stops' in before) ||
        !Array.isArray(before.stops) ||
        !('stops' in after) ||
        !Array.isArray(after.stops) ||
        before.stops.length !== after.stops.length
    )
        return false;
    const direction = (value: object) => ('direction' in value ? value.direction : undefined);
    const stops = after.stops;
    return (
        direction(before) === direction(after) &&
        before.stops.every((stop: unknown, index: number) => {
            const other: unknown = stops[index];
            return (
                typeof stop === 'object' &&
                stop !== null &&
                typeof other === 'object' &&
                other !== null &&
                'offset' in stop &&
                'offset' in other &&
                stop.offset === other.offset &&
                'color' in stop &&
                'color' in other &&
                stop.color === other.color
            );
        })
    );
}

function sameSceneProp(
    type: SceneNode['type'],
    key: string,
    before: unknown,
    after: unknown,
): boolean {
    if (before === after || isEventCallbackChange(key, before, after)) return true;
    if (type === 'table' && key === 'selectedRowKeys') return true;
    if (type === 'carousel' && key === '_workerCarouselControllerId') return true;
    if (
        (isRadioKind(type) ||
            isCheckboxKind(type) ||
            type === 'dropdown' ||
            type === 'glassTabs') &&
        sameChoiceArray(key, before, after, type === 'glassTabs')
    )
        return true;
    if (
        ((type === 'popoverContent' && key === '_tooltipLines') ||
            (type === 'collapse' && (key === '_activeKeys' || key === 'defaultActiveKeys')) ||
            (type === 'menu' && (key === '_menuExpandedKeys' || key === 'defaultExpandedKeys')) ||
            (isCheckboxKind(type) && key === 'default-value')) &&
        sameArray(before, after)
    )
        return true;
    if (type === 'tabs' && key === '_tabItems' && sameTabItems(before, after)) return true;
    return type === 'scrollView' && key === 'scrollbarTrackColor' && sameGradient(before, after);
}

function isPaintOnlyProp(type: SceneNode['type'], key: string): boolean {
    return (
        PAINT_ONLY_PROPS.has(key) ||
        (type === 'dropdown' &&
            (key === '_activeOption' || key === '_hoverOption' || key === 'value')) ||
        (type === 'tabs' && (key === '_activeKey' || key === '_tabItems')) ||
        (type === 'glassTabs' && key === 'activeColor') ||
        (type === 'tooltip' && key === '_popupOpen') ||
        (type === 'video' &&
            (key === '_videoControlsVisible' ||
                key === '_videoScrubRatio' ||
                key === 'paused' ||
                key === 'currentTime')) ||
        (type === 'menu' &&
            (key === '_menuHoveredKey' ||
                key === '_menuSelectedKey' ||
                key === '_menuScrollTop')) ||
        ((isInputKind(type) ||
            type === 'textarea' ||
            type === 'inputNumber' ||
            type === 'datePicker') &&
            TEXT_CONTROL_PAINT_PROPS.has(key)) ||
        (key === 'value' &&
            (isSliderKind(type) ||
                isSwitchKind(type) ||
                isRadioKind(type) ||
                isCheckboxKind(type) ||
                type === 'progress' ||
                type === 'glassTabs'))
    );
}

export class SceneNode {
    readonly children: SceneNode[] = [];
    parent: SceneNode | null = null;
    dirty = true;
    selfDirty = false;
    revision = 0;
    hitRevision = 0;
    structureRevision = 0;
    explicitDirtyRevision = 0;
    hitNeedsRebuild = true;
    hitChanges: Set<SceneNode> | null = null;
    paintOnlyDirty = false;
    previousProps: Record<string, unknown> | null = null;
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
        let partialSafeHitChanged = false;
        let partialPaintUnsafe = false;
        for (const key of keys) {
            if (!sameSceneProp(this.type, key, this.props[key], props[key])) {
                changed = true;
                const paintOnly = isPaintOnlyProp(this.type, key);
                if (!paintOnly) hitChanged = true;
                if (!paintOnly && !HIT_GEOMETRY_PROPS.has(key)) geometryOnly = false;
                if (
                    (this.type === 'text' && (key === '_textWidth' || key === '_textHeight')) ||
                    (this.type === 'menu' && key === '_menuExpandedKeys')
                )
                    partialSafeHitChanged = true;
                else if (!paintOnly) partialPaintUnsafe = true;
            }
        }
        if (changed || this.props !== props) {
            if (changed && !this.previousProps) this.previousProps = this.props;
            this.props = props;
            if (!changed) return;
            if (hitChanged)
                this.markHitDirty(
                    this,
                    geometryOnly && this.children.length === 0 && this.parent?.type !== 'collapse',
                );
            else this.propagatePaintDirty(this);
            if (partialSafeHitChanged && !partialPaintUnsafe && this.previousProps)
                this.paintOnlyDirty = true;
        }
    }

    markDirty(): void {
        this.explicitDirtyRevision++;
        this.markHitDirty(this, false);
    }

    private markHitDirty(origin: SceneNode, geometryOnly: boolean): void {
        this.dirty = true;
        this.revision++;
        this.hitRevision++;
        if (this === origin) {
            this.selfDirty = true;
            this.paintOnlyDirty = false;
        }
        if (this.parent) this.parent.markHitDirty(origin, geometryOnly);
        else if (geometryOnly && !this.hitNeedsRebuild) {
            if (!this.hitChanges) this.hitChanges = new Set();
            this.hitChanges.add(origin);
        } else {
            this.hitNeedsRebuild = true;
            this.hitChanges?.clear();
        }
    }

    markPaintDirty(origin: SceneNode = this): void {
        origin.explicitDirtyRevision++;
        this.propagatePaintDirty(origin);
    }

    private propagatePaintDirty(origin: SceneNode): void {
        this.dirty = true;
        if (this === origin) this.selfDirty = true;
        this.paintOnlyDirty = true;
        this.revision++;
        this.parent?.propagatePaintDirty(origin);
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
            if (
                matched &&
                (vnode.type === 'grid' || vnode.type === 'scrollView' || vnode.type === 'menu')
            )
                props._scrollbarDragProgress = matched.props._scrollbarDragProgress;
            if (vnode.type === 'popoverContent' && matched) {
                for (const key of ['_popupX', '_popupY', '_popupLayer']) {
                    if (key in matched.props) props[key] = matched.props[key];
                }
            }
            if (vnode.type === 'video' && matched && matched.props.src === props.src) {
                props._videoLoadError = matched.props._videoLoadError;
            }
            if (vnode.type === 'inputNumber') {
                props.focused = matched?.props.focused ?? false;
                props.cursorPos = matched?.props.cursorPos ?? 0;
                props._scrollLeft = matched?.props._scrollLeft ?? 0;
                props._nativeCaret = matched?.props._nativeCaret;
                props._selectionActive = matched?.props._selectionActive ?? false;
                props._selectionEnd = matched?.props._selectionEnd;
                props._numberValue = matched?.props._numberValue;
                props._numberInvalid = matched?.props._numberInvalid;
            }
            if (
                isInputKind(vnode.type) ||
                vnode.type === 'datePicker' ||
                vnode.type === 'textarea' ||
                vnode.type === 'dropdown' ||
                isSliderKind(vnode.type)
            ) {
                if (isSliderKind(vnode.type)) {
                    props._dragging = props.disabled !== true && matched?.props._dragging === true;
                    if (
                        props._dragging &&
                        ['min', 'max', 'step'].every((key) => props[key] === matched?.props[key])
                    )
                        props.value = matched?.props.value;
                }
                if (props.value === undefined) {
                    props.value =
                        matched?.props.value ??
                        props.defaultValue ??
                        (isSliderKind(vnode.type) ? (props.min ?? 0) : '');
                }
                if (vnode.type === 'glassSlider') {
                    props._hoverProgress = matched?.props._hoverProgress;
                    props._hoverVelocity = matched?.props._hoverVelocity;
                    props._dragProgress = matched?.props._dragProgress;
                    props._dragVelocity = matched?.props._dragVelocity;
                }
                if (
                    isInputKind(vnode.type) ||
                    vnode.type === 'datePicker' ||
                    vnode.type === 'textarea'
                ) {
                    props.focused = matched?.props.focused ?? false;
                    props.cursorPos = matched?.props.cursorPos ?? String(props.value).length;
                    props._nativeEmailCaret = matched?.props._nativeEmailCaret;
                    if (isInputKind(vnode.type)) {
                        props._scrollLeft = matched?.props._scrollLeft ?? 0;
                    }
                    if (isInputKind(vnode.type) || vnode.type === 'textarea') {
                        props._nativeCaret = matched?.props._nativeCaret;
                        props._selectionActive = matched?.props._selectionActive ?? false;
                        props._selectionEnd = matched?.props._selectionEnd;
                    }
                    if (vnode.type === 'textarea') {
                        props._scrollTop = matched?.props._scrollTop;
                        props._scrollHeight = matched?.props._scrollHeight;
                        props._scrollClientHeight = matched?.props._scrollClientHeight;
                        props._scrollClientWidth = matched?.props._scrollClientWidth;
                        props._textareaLayout = matched?.props._textareaLayout;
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
            if (isSwitchKind(vnode.type)) {
                props.checked =
                    props.checked ?? matched?.props.checked ?? props.defaultChecked ?? false;
                if (vnode.type === 'glassSwitch') {
                    props._glassPosition = matched?.props._glassPosition ?? (props.checked ? 1 : 0);
                    props._glassVelocity = matched?.props._glassVelocity;
                    props._hoverProgress = matched?.props._hoverProgress;
                    props._hoverVelocity = matched?.props._hoverVelocity;
                }
            }
            if (
                isRadioKind(vnode.type) ||
                isCheckboxKind(vnode.type) ||
                vnode.type === 'glassTabs'
            ) {
                props.value =
                    props.value ??
                    matched?.props.value ??
                    props.defaultValue ??
                    (isCheckboxKind(vnode.type) ? [] : '');
                if (vnode.type === 'glassRadio' || vnode.type === 'glassCheckbox') {
                    props._glassHoverIndex = matched?.props._glassHoverIndex;
                    props._hoverProgress = matched?.props._hoverProgress;
                    props._hoverVelocity = matched?.props._hoverVelocity;
                }
                if (vnode.type === 'glassTabs') {
                    props._controlledValue = vnode.props.value !== undefined;
                    props._glassPosition = matched?.props._glassPosition;
                    props._glassVelocity = matched?.props._glassVelocity;
                    props._glassDragPosition = matched?.props._glassDragPosition;
                    props._hoverProgress = matched?.props._hoverProgress;
                    props._hoverVelocity = matched?.props._hoverVelocity;
                }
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

interface ReconcileNodeState {
    dirty: boolean;
    selfDirty: boolean;
    paintOnlyDirty: boolean;
    previousProps: Record<string, unknown> | null;
    props: Record<string, unknown>;
    structureRevision: number;
    explicitDirtyRevision: number;
}

export function captureReconcileState(root: SceneNode): Map<SceneNode, ReconcileNodeState> {
    const state = new Map<SceneNode, ReconcileNodeState>();
    root.traverse((node) => {
        state.set(node, {
            dirty: node.dirty,
            selfDirty: node.selfDirty,
            paintOnlyDirty: node.paintOnlyDirty,
            previousProps: node.previousProps,
            props: node.props,
            structureRevision: node.structureRevision,
            explicitDirtyRevision: node.explicitDirtyRevision,
        });
    });
    return state;
}

export function discardTransientReconcileChanges(
    root: SceneNode,
    state: Map<SceneNode, ReconcileNodeState>,
): void {
    const visit = (node: SceneNode): void => {
        node.children.forEach(visit);
        const before = state.get(node);
        if (!before) return;
        if (
            node.selfDirty &&
            node.previousProps !== null &&
            node.structureRevision === before.structureRevision &&
            node.explicitDirtyRevision === before.explicitDirtyRevision
        ) {
            const keys = Object.keys({ ...before.props, ...node.props });
            if (
                keys.every((key) =>
                    sameSceneProp(node.type, key, before.props[key], node.props[key]),
                )
            ) {
                node.selfDirty = before.selfDirty;
                node.previousProps = before.previousProps;
                node.paintOnlyDirty = before.paintOnlyDirty;
            } else if (
                (!before.selfDirty || before.paintOnlyDirty) &&
                keys.every(
                    (key) =>
                        sameSceneProp(node.type, key, before.props[key], node.props[key]) ||
                        isPaintOnlyProp(node.type, key),
                )
            ) {
                node.paintOnlyDirty = true;
            }
        }
        node.dirty = before.dirty || node.selfDirty || node.children.some((child) => child.dirty);
    };
    visit(root);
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
