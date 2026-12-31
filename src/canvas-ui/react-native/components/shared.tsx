import React from 'react';
import {
    createVirtualGridLayout,
    DEFAULT_GRID_CELL_HEIGHT,
    layoutGridChildren,
    visibleGridChildren,
} from '../../engine/vnodes';
import type { VirtualGridLayout } from '../../engine/vnodes';
import { mergeCharacterWeapons, resolveCharacterWeaponChildren } from '../../components/Character';
import { layoutStacks, validateStackProps } from '../../engine/stack';
import { SceneNode } from '../../scene';
import { number } from '../../components/draw-utils';
import { validateScrollDuration, validateScrollTop } from '../../components/Scrollbar';
import { nativeContentHeight } from '../scroll-view';
import type { VNode } from '../../types';
import type { NativeCanvasKind, NativeCanvasNode } from '../scene';
import type { Transform } from '../../types';
import { composeNativeTransforms, nativeTransform, translateNativeTransform } from '../transform';

export const kindSymbol = Symbol.for('rnative55.web-canvas-ui.kind');

const transformLayerKinds = new Set<NativeCanvasKind>([
    'rect',
    'circle',
    'character',
    'text',
    'button',
    'input',
    'textarea',
    'inputNumber',
    'switch',
    'slider',
    'radio',
    'checkbox',
    'dropdown',
    'datePicker',
    'progress',
    'pagination',
    'table',
    'menu',
    'alert',
    'image',
    'icon',
    'upload',
    'video',
    'customDraw',
    'canvasView',
    'stack',
    'flex',
    'form',
    'formItem',
    'gridItem',
    'tabs',
    'collapse',
    'carousel',
    'tooltip',
    'popover',
]);

export type MarkedComponent<Props> = ((props: Props) => null) & {
    displayName?: string;
    [kindSymbol]?: NativeCanvasKind;
};

export function createComponent<Props>(kind: NativeCanvasKind): MarkedComponent<Props> {
    const component = (() => null) as MarkedComponent<Props>;
    component.displayName = kind[0].toUpperCase() + kind.slice(1);
    component[kindSymbol] = kind;
    return component;
}

const transformContainer = createComponent<Record<string, unknown>>('group');

interface LayoutChild {
    element: React.ReactElement;
    vnode: VNode;
    path: string;
    identity: readonly (string | number | null)[];
}

const virtualGridLayouts = new WeakMap<
    object,
    {
        path: string;
        identity: string;
        props: Record<string, unknown>;
        entries: LayoutChild[];
        layout: VirtualGridLayout;
    }
>();

function sameProps(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every(
            (key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]),
        )
    );
}

function isCanvasKind(value: unknown): value is NativeCanvasKind {
    return (
        typeof value === 'string' &&
        [
            'rect',
            'circle',
            'character',
            'weapon',
            'text',
            'button',
            'glassButton',
            'input',
            'textarea',
            'inputNumber',
            'switch',
            'slider',
            'radio',
            'checkbox',
            'dropdown',
            'datePicker',
            'tabs',
            'tabItem',
            'collapse',
            'collapseItem',
            'carousel',
            'carouselItem',
            'progress',
            'pagination',
            'table',
            'menu',
            'dialog',
            'alert',
            'tooltip',
            'popover',
            'popoverContent',
            'image',
            'icon',
            'upload',
            'video',
            'scrollView',
            'stack',
            'flex',
            'group',
            'form',
            'formItem',
            'grid',
            'gridItem',
            'glassTabs',
            'glassCard',
            'glassSlider',
            'glassSwitch',
            'glassRadio',
            'glassCheckbox',
            'glassInput',
            'customDraw',
            'canvasView',
        ].includes(value)
    );
}

export function compileChildren(children: React.ReactNode): NativeCanvasNode[] {
    interface VirtualWindow {
        entries: LayoutChild[];
        layout: VirtualGridLayout;
        scrollTop: number;
        height: number;
    }

    function layoutChildren(
        children: React.ReactNode,
        path: string,
        identity: readonly (string | number | null)[],
    ): LayoutChild[] {
        if (children === null || children === undefined || typeof children === 'boolean') return [];
        if (Array.isArray(children)) {
            return children.flatMap((child, index) =>
                layoutChildren(
                    child,
                    `${path}.${index}`,
                    React.isValidElement(child) && child.key !== null
                        ? [...identity, 'key', child.key]
                        : [...identity, 'index', index],
                ),
            );
        }
        if (!React.isValidElement(children)) {
            throw new Error(`Unsupported child inside <Canvas> at ${path}.`);
        }
        if (children.type === React.Fragment) {
            const props = children.props as { children?: React.ReactNode };
            return layoutChildren(props.children, path, [...identity, 'fragment', children.key]);
        }
        const type = (children.type as MarkedComponent<unknown>)[kindSymbol];
        if (!isCanvasKind(type)) {
            throw new Error(`Unsupported component inside <Canvas> at ${path}.`);
        }
        return [
            {
                element: children,
                vnode: {
                    type,
                    key: children.key,
                    props: { ...(children.props as Record<string, unknown>) },
                    children: [],
                },
                path,
                identity,
            },
        ];
    }

    function stackMeasurement(node: NativeCanvasNode, parentX = 0, parentY = 0): SceneNode {
        const x = number(node.props.x, 0);
        const y = number(node.props.y, 0);
        const props: Record<string, unknown> = {
            ...node.props,
            x: x - parentX,
            y: y - parentY,
            visible: !node.hidden,
        };
        if (node.type === 'text') {
            props._textWidth = number(node.props._availableWidth, 100);
            props._textHeight = number(node.props._availableHeight, 40);
        }
        const scene = new SceneNode(node.type, props);
        for (const child of node.children ?? []) {
            const nested = node.transformedGroup
                ? stackMeasurement(child)
                : stackMeasurement(child, x, y);
            nested.parent = scene;
            scene.children.push(nested);
        }
        return scene;
    }

    function translateNode(node: NativeCanvasNode, x: number, y: number): NativeCanvasNode {
        return {
            ...node,
            ...(node.transform
                ? { transform: translateNativeTransform(node.transform, x, y) }
                : {}),
            props: {
                ...node.props,
                x: number(node.props.x, 0) + x,
                y: number(node.props.y, 0) + y,
            },
            children: node.transformedGroup
                ? node.children
                : node.children?.map((child) => translateNode(child, x, y)),
        };
    }

    function rejectNestedDialogs(nodes: NativeCanvasNode[]): void {
        for (const node of nodes) {
            if (node.type === 'dialog' && !node.hidden && node.props.visible !== false)
                throw new Error(
                    'React Native Dialog cannot be nested inside a transformed canvas layer.',
                );
            if (node.children) rejectNestedDialogs(node.children);
        }
    }

    function transformGlassChild(node: NativeCanvasNode, transform: Transform): NativeCanvasNode {
        if (
            node.transformedGroup ||
            [
                'scrollView',
                'dialog',
                'dropdown',
                'datePicker',
                'inputNumber',
                'pagination',
                'tabs',
                'collapse',
                'carousel',
            ].includes(node.type)
        )
            throw new Error(
                `React Native ${node.type} cannot be nested inside a transformed GlassCard.`,
            );
        return {
            ...node,
            transform: node.transform
                ? composeNativeTransforms(transform, node.transform)
                : transform,
            children: node.children?.map((child) => transformGlassChild(child, transform)),
        };
    }

    function compileChild(
        child: React.ReactNode,
        path: string,
        offsetX = 0,
        offsetY = 0,
        ancestorHidden = false,
        identity: readonly (string | number | null)[] = ['canvas'],
        available?: { width: number; height: number },
        stableKeys = false,
    ): NativeCanvasNode[] {
        if (child === null || child === undefined || typeof child === 'boolean') return [];
        if (Array.isArray(child)) {
            return child.flatMap((item, index) =>
                compileChild(
                    item,
                    `${path}.${index}`,
                    offsetX,
                    offsetY,
                    ancestorHidden,
                    React.isValidElement(item) && item.key !== null
                        ? [...identity, 'key', item.key]
                        : [...identity, 'index', index],
                    available,
                    stableKeys,
                ),
            );
        }
        if (!React.isValidElement(child)) {
            throw new Error(
                `Unsupported child inside <Canvas> at ${path}. Use a React Native Canvas UI component.`,
            );
        }
        if (child.type === React.Fragment) {
            const props = child.props as { children?: React.ReactNode };
            return compileChild(
                props.children,
                path,
                offsetX,
                offsetY,
                ancestorHidden,
                [...identity, 'fragment', child.key],
                available,
                stableKeys,
            );
        }

        const kind = (child.type as MarkedComponent<unknown>)[kindSymbol];
        if (!isCanvasKind(kind)) {
            throw new Error(
                `Unsupported component inside <Canvas> at ${path}. Use a React Native Canvas UI component.`,
            );
        }
        const props = { ...(child.props as Record<string, unknown>) };
        const inheritedAvailable = props._nativeAvailable;
        if (
            !available &&
            typeof inheritedAvailable === 'object' &&
            inheritedAvailable !== null &&
            'width' in inheritedAvailable &&
            typeof inheritedAvailable.width === 'number' &&
            'height' in inheritedAvailable &&
            typeof inheritedAvailable.height === 'number'
        ) {
            available = { width: inheritedAvailable.width, height: inheritedAvailable.height };
        }
        delete props._nativeAvailable;
        if (available) {
            props._availableWidth = available.width;
            props._availableHeight = available.height;
        }
        if (kind === 'dialog' && props.open !== true) return [];
        const hidden = ancestorHidden || props.visible === false;
        const childrenProp: unknown = props.children;
        delete props.children;
        const localX = typeof props.x === 'number' ? props.x : 0;
        const localY = typeof props.y === 'number' ? props.y : 0;
        props.x = localX + offsetX;
        props.y = localY + offsetY;
        if ((kind === 'button' || kind === 'glassButton') && props.text === undefined) {
            props.text =
                typeof childrenProp === 'string' || typeof childrenProp === 'number'
                    ? childrenProp
                    : '';
        } else if (
            childrenProp !== undefined &&
            childrenProp !== null &&
            ![
                'group',
                'form',
                'formItem',
                'stack',
                'flex',
                'grid',
                'gridItem',
                'character',
                'scrollView',
                'tabs',
                'tabItem',
                'collapse',
                'collapseItem',
                'carousel',
                'carouselItem',
                'dialog',
                'popover',
                'popoverContent',
                'tooltip',
                'glassCard',
                'glassTabs',
            ].includes(kind)
        ) {
            throw new Error(`<${kind}> does not accept children.`);
        }
        const key = child.key ?? `${kind}-${path}`;
        const nodeIdentity = [...identity, kind, child.key];
        if (kind === 'character') {
            const childWeapons = resolveCharacterWeaponChildren(
                compileChild(
                    childrenProp as React.ReactNode,
                    `${path}.${String(key)}.weapon`,
                    0,
                    0,
                    hidden,
                    nodeIdentity,
                    undefined,
                    true,
                ).map((node) => ({
                    type: node.type,
                    props: node.props,
                    children: node.children,
                })),
            );
            const mergedWeapons = mergeCharacterWeapons(props.weapons, childWeapons);
            if (mergedWeapons !== props.weapons) props.weapons = mergedWeapons;
        }
        const stateKey = JSON.stringify(nodeIdentity);
        const renderKey = stateKey;
        const childOffsetX = offsetX + localX;
        const childOffsetY = offsetY + localY;
        const neutralTransform =
            number(props.rotation, 0) === 0 &&
            number(props.scaleX, 1) === 1 &&
            number(props.scaleY, 1) === 1;
        const flexResize = number(props.flexGrow, 0) !== 0 || number(props.flexShrink, 0) !== 0;
        const glassTransform =
            kind.startsWith('glass') && !neutralTransform
                ? nativeTransform(
                      number(props.x, 0),
                      number(props.y, 0),
                      number(props.rotation, 0),
                      number(props.scaleX, 1),
                      number(props.scaleY, 1),
                  )
                : undefined;
        if (
            transformLayerKinds.has(kind) &&
            !(neutralTransform && flexResize) &&
            (props.rotation !== undefined ||
                props.scaleX !== undefined ||
                props.scaleY !== undefined)
        ) {
            const content = React.cloneElement(
                child as React.ReactElement<Record<string, unknown>>,
                {
                    x: 0,
                    y: 0,
                    rotation: undefined,
                    scaleX: undefined,
                    scaleY: undefined,
                    _nativeAvailable: available,
                },
            );
            const nested = compileChild(
                content,
                `${path}.${String(key)}.content`,
                0,
                0,
                hidden,
                nodeIdentity,
                available,
                stableKeys,
            );
            rejectNestedDialogs(nested);
            return [
                {
                    type: 'group',
                    key: renderKey,
                    props,
                    hidden,
                    stateKey,
                    transformedGroup: true,
                    scrollChildren: content,
                    children: nested,
                },
            ];
        }
        if (kind === 'tooltip') {
            const entries = layoutChildren(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                nodeIdentity,
            );
            if (entries.length !== 1 || entries[0].vnode.type === 'popoverContent')
                throw new Error('Tooltip requires exactly one trigger.');
            const trigger = entries[0];
            const mark = (node: NativeCanvasNode): NativeCanvasNode => {
                if (node.transformedGroup)
                    throw new Error(
                        'React Native Tooltip cannot use a transformed component as its trigger; place Tooltip inside the transformed Group instead.',
                    );
                return {
                    ...node,
                    tooltipKeys: [...(node.tooltipKeys ?? []), stateKey],
                    children: node.children?.map(mark),
                };
            };
            return [
                { type: kind, key: renderKey, props, hidden, stateKey },
                ...compileChild(
                    trigger.element,
                    trigger.path,
                    childOffsetX,
                    childOffsetY,
                    hidden,
                    trigger.identity,
                    undefined,
                    true,
                ).map(mark),
            ];
        }
        if (kind === 'popover') {
            const entries = layoutChildren(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                nodeIdentity,
            );
            if (
                entries.length !== 2 ||
                entries[0].vnode.type === 'popoverContent' ||
                entries[1].vnode.type !== 'popoverContent'
            )
                throw new Error('Popover requires one trigger followed by PopoverContent.');
            const [trigger, content] = entries;
            const { width, height, children, backgroundColor, borderColor } = content.vnode.props;
            if (
                typeof width !== 'number' ||
                !Number.isFinite(width) ||
                width <= 0 ||
                typeof height !== 'number' ||
                !Number.isFinite(height) ||
                height <= 0
            )
                throw new Error('PopoverContent requires positive finite width and height.');
            const mark = (node: NativeCanvasNode): NativeCanvasNode => {
                if (node.transformedGroup)
                    throw new Error(
                        'React Native Popover cannot use a transformed component as its trigger; place Popover inside the transformed Group instead.',
                    );
                return {
                    ...node,
                    popoverKeys: [...(node.popoverKeys ?? []), stateKey],
                    children: node.children?.map(mark),
                };
            };
            return [
                {
                    type: kind,
                    key: renderKey,
                    props: {
                        ...props,
                        contentWidth: width,
                        contentHeight: height,
                        contentBackgroundColor: backgroundColor,
                        contentBorderColor: borderColor,
                    },
                    hidden,
                    stateKey,
                    popoverChildren: children as React.ReactNode,
                },
                ...compileChild(
                    trigger.element,
                    trigger.path,
                    childOffsetX,
                    childOffsetY,
                    hidden,
                    trigger.identity,
                    undefined,
                    true,
                ).map(mark),
            ];
        }
        if (kind === 'dialog') {
            props.x = localX;
            props.y = localY;
            return [
                {
                    type: kind,
                    key: renderKey,
                    props,
                    hidden,
                    stateKey,
                    dialogChildren: childrenProp as React.ReactNode,
                },
            ];
        }
        if (kind === 'scrollView') {
            const { width, height, contentHeight, showScrollbar, onScroll } = props;
            validateScrollTop(props.scrollTop, 'ScrollView');
            validateScrollDuration(props.scrollDuration, 'ScrollView');
            if (
                typeof width !== 'number' ||
                !Number.isFinite(width) ||
                width <= 0 ||
                typeof height !== 'number' ||
                !Number.isFinite(height) ||
                height <= 0
            )
                throw new Error('ScrollView requires positive finite width and height.');
            if (
                contentHeight !== undefined &&
                (typeof contentHeight !== 'number' ||
                    !Number.isFinite(contentHeight) ||
                    contentHeight < 0)
            )
                throw new Error('ScrollView contentHeight must be a nonnegative finite number.');
            if (onScroll !== undefined && typeof onScroll !== 'function')
                throw new TypeError('ScrollView onScroll must be a function.');
            if (showScrollbar !== undefined && typeof showScrollbar !== 'boolean')
                throw new TypeError('ScrollView showScrollbar must be a boolean.');
            return [
                {
                    type: kind,
                    key: renderKey,
                    props,
                    hidden,
                    stateKey,
                    scrollChildren: childrenProp as React.ReactNode,
                },
            ];
        }
        if (kind === 'grid') {
            validateScrollTop(props.scrollTop, 'Grid');
            validateScrollDuration(props.scrollDuration, 'Grid');
            const virtualWindow = props._nativeVirtualWindow as VirtualWindow | undefined;
            const cacheKey =
                !virtualWindow && props.virtual === true && typeof childrenProp === 'object'
                    ? childrenProp
                    : null;
            const gridIdentity = JSON.stringify(nodeIdentity);
            const cached = cacheKey && virtualGridLayouts.get(cacheKey);
            const reusable =
                cached &&
                cached.path === path &&
                cached.identity === gridIdentity &&
                sameProps(cached.props, props)
                    ? cached
                    : undefined;
            const entries =
                virtualWindow?.entries ??
                reusable?.entries ??
                layoutChildren(
                    childrenProp as React.ReactNode,
                    `${path}.${String(key)}`,
                    nodeIdentity,
                );
            if (props.virtual === true && props.height === undefined)
                throw new RangeError('Virtual Grid requires a positive finite height.');
            const layout =
                virtualWindow?.layout ??
                reusable?.layout ??
                (() => {
                    const vnode: VNode = {
                        type: 'grid',
                        key: String(key),
                        props,
                        children: entries.map((entry) => entry.vnode),
                    };
                    return props.virtual === true
                        ? createVirtualGridLayout(vnode)
                        : layoutGridChildren(vnode);
                })();
            if (cacheKey && !reusable && 'entries' in layout) {
                virtualGridLayouts.set(cacheKey, {
                    path,
                    identity: gridIdentity,
                    props,
                    entries,
                    layout,
                });
            }
            const transformed =
                number(props.rotation, 0) !== 0 ||
                number(props.scaleX, 1) !== 1 ||
                number(props.scaleY, 1) !== 1;
            if (props.height !== undefined || (transformed && !virtualWindow)) {
                if (props.onScroll !== undefined && typeof props.onScroll !== 'function')
                    throw new TypeError('Grid onScroll must be a function.');
                const clone = (extra: Record<string, unknown>) =>
                    React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
                        x: 0,
                        y: 0,
                        height: undefined,
                        virtual: undefined,
                        rotation: undefined,
                        scaleX: undefined,
                        scaleY: undefined,
                        ...extra,
                    });
                const unboundedHeight =
                    props.height === undefined
                        ? Math.max(
                              layout.contentHeight,
                              nativeContentHeight(compileChildren(clone({}))),
                          )
                        : undefined;
                return [
                    {
                        type: 'scrollView',
                        key: renderKey,
                        props: {
                            ...props,
                            width: layout.width,
                            height: props.height ?? unboundedHeight,
                            contentHeight: layout.contentHeight,
                        },
                        hidden,
                        stateKey,
                        gridViewport: true,
                        unboundedGrid: props.height === undefined,
                        ...(props.virtual === true && 'entries' in layout
                            ? {
                                  scrollChildrenAt: (scrollTop: number) =>
                                      clone({
                                          _nativeVirtualWindow: {
                                              entries,
                                              layout,
                                              scrollTop,
                                              height: props.height,
                                          },
                                      }),
                              }
                            : { scrollChildren: clone({}) }),
                    },
                ];
            }
            const placedChildren = virtualWindow
                ? visibleGridChildren(
                      virtualWindow.layout,
                      virtualWindow.scrollTop,
                      virtualWindow.height,
                      number(props.cellHeight, DEFAULT_GRID_CELL_HEIGHT) + number(props.gap, 0),
                  )
                : 'children' in layout
                  ? layout.children
                  : [];
            return placedChildren.flatMap((placedChild, index) => {
                const entry =
                    entries[
                        virtualWindow ? number(placedChild.props._gridVirtualIndex, index) : index
                    ];
                const placed = placedChild.props;
                const original = entry.vnode.props;
                const x = typeof original.x === 'number' ? original.x : 0;
                const y = typeof original.y === 'number' ? original.y : 0;
                if (
                    typeof placed.x !== 'number' ||
                    typeof placed.y !== 'number' ||
                    typeof placed._availableWidth !== 'number' ||
                    typeof placed._availableHeight !== 'number'
                ) {
                    throw new Error('React Native Grid produced an invalid child layout.');
                }
                return compileChild(
                    entry.element,
                    entry.path,
                    childOffsetX + placed.x - x,
                    childOffsetY + placed.y - y,
                    hidden,
                    entry.identity,
                    { width: placed._availableWidth, height: placed._availableHeight },
                    true,
                );
            });
        }
        if (kind === 'stack' || kind === 'flex') {
            validateStackProps(props, kind);
            const entries = layoutChildren(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                nodeIdentity,
            );
            const container = new SceneNode(kind, props);
            const items = entries.map((entry) => {
                const x = number(entry.vnode.props.x, 0);
                const y = number(entry.vnode.props.y, 0);
                const nodes = compileChild(
                    entry.element,
                    entry.path,
                    -x,
                    -y,
                    hidden,
                    entry.identity,
                    undefined,
                    true,
                );
                const direct =
                    kind === 'flex' && nodes.length === 1 && nodes[0].type === entry.vnode.type;
                let item: SceneNode;
                if (direct) {
                    item = stackMeasurement(nodes[0]);
                    item.setProps({ _stackUserX: x, _stackUserY: y });
                } else {
                    const nestedFlex = entry.vnode.type === 'flex';
                    item = new SceneNode('group', {
                        visible:
                            entry.vnode.props.visible !== false && (nodes.length > 0 || nestedFlex),
                        _stackUserX: x,
                        _stackUserY: y,
                        flexGrow: entry.vnode.props.flexGrow,
                        flexShrink: entry.vnode.props.flexShrink,
                    });
                    if (nestedFlex) {
                        const box = new SceneNode('rect', {
                            width: number(entry.vnode.props.width, 0),
                            height: number(entry.vnode.props.height, 0),
                        });
                        box.parent = item;
                        item.children.push(box);
                    }
                    for (const node of nodes) {
                        const measured = stackMeasurement(node);
                        measured.parent = item;
                        item.children.push(measured);
                    }
                }
                item.parent = container;
                container.children.push(item);
                return { item, nodes, direct };
            });
            layoutStacks(container);
            return items.flatMap(({ item, nodes, direct }) =>
                nodes.map((node) => {
                    const dimension = item.props._flexDimension;
                    const resized =
                        direct && (dimension === 'width' || dimension === 'height')
                            ? {
                                  ...node,
                                  props: { ...node.props, [dimension]: item.props[dimension] },
                              }
                            : node;
                    return translateNode(
                        resized,
                        childOffsetX + number(item.props.x, 0),
                        childOffsetY + number(item.props.y, 0),
                    );
                }),
            );
        }
        if (kind === 'gridItem') {
            const nested = compileChild(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                childOffsetX,
                childOffsetY,
                hidden,
                nodeIdentity,
                available,
                stableKeys,
            );
            if (!available || !props.backgroundColor) return nested;
            return [
                {
                    type: 'rect',
                    key: `${stateKey}:background`,
                    stateKey: `${stateKey}:background`,
                    hidden,
                    props: {
                        x: childOffsetX,
                        y: childOffsetY,
                        width: available.width,
                        height: available.height,
                        color: props.backgroundColor,
                    },
                },
                ...nested,
            ];
        }
        if (
            kind === 'group' &&
            (props.rotation !== undefined ||
                props.scaleX !== undefined ||
                props.scaleY !== undefined)
        ) {
            const nested = compileChild(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                0,
                0,
                hidden,
                nodeIdentity,
                undefined,
                stableKeys,
            );
            rejectNestedDialogs(nested);
            return [
                {
                    type: kind,
                    key: renderKey,
                    props,
                    hidden,
                    stateKey,
                    transformedGroup: true,
                    scrollChildren: childrenProp as React.ReactNode,
                    children: nested,
                },
            ];
        }
        const childOnlyContainers = new Set(['group', 'form', 'formItem']);
        if (childOnlyContainers.has(kind)) {
            return compileChild(
                childrenProp as React.ReactNode,
                `${path}.${String(key)}`,
                childOffsetX,
                childOffsetY,
                hidden,
                nodeIdentity,
                undefined,
                stableKeys,
            );
        }
        if (
            kind === 'glassCard' ||
            kind === 'popoverContent' ||
            kind === 'tabs' ||
            kind === 'tabItem' ||
            kind === 'collapse' ||
            kind === 'collapseItem' ||
            kind === 'carousel' ||
            kind === 'carouselItem'
        ) {
            const transformedItem =
                (kind === 'tabItem' || kind === 'collapseItem' || kind === 'carouselItem') &&
                (props.rotation !== undefined ||
                    props.scaleX !== undefined ||
                    props.scaleY !== undefined);
            const nestedChildren = transformedItem
                ? React.createElement(
                      transformContainer,
                      { rotation: props.rotation, scaleX: props.scaleX, scaleY: props.scaleY },
                      childrenProp as React.ReactNode,
                  )
                : (childrenProp as React.ReactNode);
            const nested = compileChild(
                nestedChildren,
                `${path}.${String(key)}`,
                childOffsetX,
                childOffsetY,
                hidden,
                nodeIdentity,
                undefined,
                stableKeys,
            );
            const node = { type: kind, key: renderKey, props, hidden, stateKey };
            if (
                kind === 'tabs' ||
                kind === 'tabItem' ||
                kind === 'collapse' ||
                kind === 'collapseItem' ||
                kind === 'carousel' ||
                kind === 'carouselItem'
            ) {
                return [{ ...node, children: nested }];
            }
            return glassTransform
                ? [
                      { ...node, transform: glassTransform },
                      ...nested.map((item) => transformGlassChild(item, glassTransform)),
                  ]
                : [node, ...nested];
        }
        const node = { type: kind, key: renderKey, props, hidden, stateKey };
        return [glassTransform ? { ...node, transform: glassTransform } : node];
    }

    return compileChild(children, 'canvas');
}
