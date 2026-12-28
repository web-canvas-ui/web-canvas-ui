import { sceneNodesByType, type SceneNode } from '../scene';
import type { CanvasEventTarget, Transform } from '../types';
import { IDENTITY_TRANSFORM } from '../types';
import { number } from '../components/draw-utils';
import { circleProgressGeometry } from '../components/Progress/logic';
import { alertCloseBounds } from '../components/Alert';
import { dropdownMetrics } from '../components/Dropdown';
import { menuMetrics } from '../components/Menu/logic';
import type { MenuDrawProps } from '../components/Menu';
import { carouselControlIndex } from '../components/Carousel';
import {
    activeDialog,
    controlSize,
    hasVisibleAncestors,
    isDescendantOf,
    isInteractive,
} from './nodes';
import { invertPoint, multiplyTransform, nodeTransform } from './transform';
import { containsPoint, SpatialIndex, transformBounds, type Bounds } from './spatial-index';
import { gridScrollbarMetrics } from './vnodes';
import type { EngineCore } from './state';

/**
 * Geometry: resolve client (viewport) coordinates to canvas / node-local space and
 * determine which interactive node, if any, is under a pointer, honouring modal
 * dialogs and grid/carousel clipping. Pure apart from reading the live scene graph.
 */

export interface HitResult {
    node: SceneNode;
    x: number;
    y: number;
}

export function inPopup(node: SceneNode): boolean {
    return popupLayer(node) > 0;
}

export function popupLayer(node: SceneNode): number {
    let current: SceneNode | null = node;
    while (current) {
        if (current.type === 'popoverContent') return number(current.props._popupLayer, 0);
        current = current.parent;
    }
    return 0;
}

export function canvasPoint(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
): { x: number; y: number } | null {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
        x: ((clientX - rect.left) * canvas.width) / rect.width / core.pixelRatio,
        y: ((clientY - rect.top) * canvas.height) / rect.height / core.pixelRatio,
    };
}

export function localPoint(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
    target: SceneNode,
): { x: number; y: number } | null {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((clientX - rect.left) * canvas.width) / rect.width / core.pixelRatio;
    const y = ((clientY - rect.top) * canvas.height) / rect.height / core.pixelRatio;
    let ancestor: SceneNode | null = target;
    while (ancestor && ancestor !== core.scene) ancestor = ancestor.parent;
    return ancestor ? invertPoint(x, y, nodeTransform(target)) : null;
}

export function isWithinClip(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
    node: SceneNode,
): boolean {
    if (node.type === 'popoverContent') return true;
    let parent = node.parent;
    while (parent) {
        if (parent.type === 'popoverContent') {
            const point = localPoint(core, canvas, clientX, clientY, parent);
            return (
                !!point &&
                point.x >= 0 &&
                point.x <= number(parent.props.width, 0) &&
                point.y >= 0 &&
                point.y <= number(parent.props.height, 0)
            );
        }
        if (parent.type === 'dialog') break;
        if (
            (parent.type === 'group' && parent.props._tableCell === true) ||
            (parent.type === 'grid' && typeof parent.props.height === 'number') ||
            parent.type === 'scrollView' ||
            parent.type === 'carousel'
        ) {
            const point = localPoint(core, canvas, clientX, clientY, parent);
            const width =
                parent.type === 'grid' || parent.type === 'scrollView'
                    ? number(parent.props._gridWidth, number(parent.props.width, 0))
                    : number(parent.props.width, 300);
            const height = number(parent.props.height, parent.type === 'carousel' ? 180 : 0);
            if (!point || point.x < 0 || point.x > width || point.y < 0 || point.y > height) {
                return false;
            }
        }
        parent = parent.parent;
    }
    return true;
}

interface HitCandidate {
    node: SceneNode;
    transform: Transform;
    order: number;
}

interface HitIndex {
    revision: number;
    index: SpatialIndex<HitCandidate>;
    unbounded: HitCandidate[];
    modal: HitCandidate | undefined;
    byNode: Map<SceneNode, HitCandidate>;
    changed: Map<SceneNode, { candidate: HitCandidate; bounds: Bounds | null }>;
}

export interface HitSnapshotEntry {
    key: string;
    kind: string;
    bounds: readonly [number, number, number, number];
    order: number;
    cursor: 'pointer' | 'ew-resize' | null;
    feedback: boolean;
    hitTestId?: number;
}

export interface ComponentGuideSnapshotEntry {
    id: number;
    kind: string;
    x: number;
    y: number;
    width: number;
    height: number;
    transform: Transform;
    clipBounds: readonly [number, number, number, number];
}

export interface HitSnapshot {
    revision: number;
    entries: HitSnapshotEntry[];
    scrollRegions?: Array<readonly [number, number, number, number]>;
    touchSliderRegions?: Array<readonly [number, number, number, number]>;
    componentGuides?: ComponentGuideSnapshotEntry[];
}

const hitIndexes = new WeakMap<SceneNode, HitIndex>();

function candidateBounds(candidate: HitCandidate) {
    const { node, transform } = candidate;
    if (
        node.type === 'dialog' ||
        node.type === 'video' ||
        (node.type === 'dropdown' && node.props.open)
    )
        return null;
    if (node.type === 'alert') {
        const box = alertCloseBounds(node.props);
        return transformBounds(transform, box.x, box.y, box.width, box.height);
    }
    let width: number;
    let height: number;
    if (node.type === 'popoverContent') {
        width = number(node.props.width, 0);
        height = number(node.props.height, 0);
    } else if (node.type === 'grid' || node.type === 'scrollView') {
        width = number(node.props._gridWidth, number(node.props.width, 0));
        height = number(node.props.height, 0);
    } else if (node.type === 'tabs' || node.type === 'carousel' || node.type === 'collapse') {
        width = number(node.props.width, 300);
        height =
            node.type === 'collapse'
                ? node.children.reduce(
                      (total, child) =>
                          total +
                          number(child.props._collapseHeaderHeight, 40) +
                          (child.props._expanded ? number(child.props.height, 100) : 0),
                      0,
                  )
                : number(node.props.height, node.type === 'tabs' ? 200 : 180);
    } else {
        ({ width, height } = controlSize(node));
    }
    return transformBounds(transform, 0, 0, width, height);
}

function getHitIndex(scene: SceneNode): HitIndex {
    const previous = hitIndexes.get(scene);
    if (previous?.revision === scene.hitRevision) return previous;
    if (previous && !scene.hitNeedsRebuild && scene.hitChanges) {
        for (const node of scene.hitChanges) {
            const candidate = previous.byNode.get(node);
            if (!candidate) continue;
            candidate.transform = nodeTransform(node);
            previous.changed.set(node, { candidate, bounds: candidateBounds(candidate) });
            if (previous.changed.size > 256) break;
        }
        scene.hitChanges.clear();
        if (previous.changed.size <= 256) {
            previous.revision = scene.hitRevision;
            return previous;
        }
    }
    const candidates: HitCandidate[] = [];
    const collect = (
        node: SceneNode,
        parent: Transform,
        parentVisible: boolean,
        insideDialog: boolean,
    ) => {
        const visible = parentVisible && node.props.visible !== false;
        if (!visible || (node.type === 'dialog' && (insideDialog || node.props.open !== true)))
            return;
        // Dialogs render in viewport space, outside their enclosing group transforms.
        const transform: Transform =
            node.type === 'popoverContent'
                ? [1, 0, 0, 1, number(node.props._popupX, 0), number(node.props._popupY, 0)]
                : node.type === 'dialog'
                  ? multiplyTransform(IDENTITY_TRANSFORM, node.props)
                  : multiplyTransform(parent, node.props);
        if (
            isInteractive(node.type) ||
            (node.type === 'alert' && node.props.closable === true) ||
            node.type === 'popoverContent' ||
            (node.type === 'dialog' && node.props.open === true) ||
            ((node.type === 'text' || node.type === 'image' || node.type === 'icon') &&
                typeof node.props.onClick === 'function') ||
            (node.type === 'video' && node.props.controls === true)
        ) {
            candidates.push({ node, transform, order: 0 });
        }
        node.children.forEach((child) =>
            collect(child, transform, visible, insideDialog || node.type === 'dialog'),
        );
    };
    collect(scene, IDENTITY_TRANSFORM, true, false);
    const modal = [...candidates].reverse().find((candidate) => candidate.node.type === 'dialog');
    candidates.sort((a, b) => Number(inPopup(a.node)) - Number(inPopup(b.node)));
    const entries: Array<{
        bounds: NonNullable<ReturnType<typeof candidateBounds>>;
        value: HitCandidate;
    }> = [];
    const unbounded: HitCandidate[] = [];
    candidates.forEach((candidate, order) => {
        candidate.order = order;
        const bounds = candidateBounds(candidate);
        if (bounds) entries.push({ bounds, value: candidate });
        else unbounded.push(candidate);
    });
    const result: HitIndex = {
        revision: scene.hitRevision,
        index: new SpatialIndex(entries),
        unbounded,
        modal,
        byNode: new Map(candidates.map((candidate) => [candidate.node, candidate])),
        changed: new Map(),
    };
    scene.hitNeedsRebuild = false;
    scene.hitChanges?.clear();
    hitIndexes.set(scene, result);
    return result;
}

function intersectBounds(left: Bounds, right: Bounds): Bounds | null {
    const bounds = {
        left: Math.max(left.left, right.left),
        top: Math.max(left.top, right.top),
        right: Math.min(left.right, right.right),
        bottom: Math.min(left.bottom, right.bottom),
    };
    return bounds.left <= bounds.right && bounds.top <= bounds.bottom ? bounds : null;
}

function clipBounds(node: SceneNode): Bounds | null {
    let width: number;
    let height: number;
    if (node.type === 'popoverContent') {
        width = number(node.props.width, 0);
        height = number(node.props.height, 0);
    } else if (node.type === 'scrollView' || node.type === 'grid') {
        if (node.type === 'grid' && typeof node.props.height !== 'number') return null;
        width = number(node.props._gridWidth, number(node.props.width, 0));
        height = number(node.props.height, 0);
    } else if (node.type === 'carousel') {
        width = number(node.props.width, 300);
        height = number(node.props.height, 180);
    } else return null;
    return transformBounds(nodeTransform(node), 0, 0, width, height);
}

function visibleCandidateBounds(
    candidate: HitCandidate,
    initialBounds: Bounds | null = candidateBounds(candidate),
): Bounds | null {
    let bounds = initialBounds;
    if (!bounds) return null;
    if (candidate.node.type === 'popoverContent') return bounds;
    let parent = candidate.node.parent;
    while (parent) {
        if (parent.type === 'dialog') break;
        const clip = clipBounds(parent);
        if (clip) {
            bounds = intersectBounds(bounds, clip);
            if (!bounds) return null;
        }
        if (parent.type === 'popoverContent') break;
        parent = parent.parent;
    }
    return bounds;
}

function hitCursor(node: SceneNode): HitSnapshotEntry['cursor'] {
    if (node.props.disabled === true) return null;
    if (isSliderKind(node.type)) return 'ew-resize';
    if (
        isButtonKind(node.type) ||
        node.type === 'upload' ||
        isSwitchKind(node.type) ||
        node.type === 'dropdown' ||
        node.type === 'tabs' ||
        node.type === 'collapse' ||
        isRadioKind(node.type) ||
        node.type === 'glassTabs' ||
        isCheckboxKind(node.type) ||
        node.type === 'carousel' ||
        node.type === 'customDraw' ||
        node.type === 'canvasView' ||
        (['text', 'image', 'icon'].includes(node.type) && typeof node.props.onClick === 'function')
    )
        return 'pointer';
    return null;
}

export function componentGuideSize(
    node: SceneNode,
): { x: number; y: number; width: number; height: number } | null {
    const props = node.props;
    switch (node.type) {
        case 'root':
        case 'group':
        case 'form':
        case 'formItem':
        case 'tabItem':
        case 'carouselItem':
        case 'tooltip':
        case 'popover':
            return null;
        case 'circle': {
            const radius = number(props.radius, 10);
            return { x: -radius, y: -radius, width: radius * 2, height: radius * 2 };
        }
        case 'rect':
            return {
                x: 0,
                y: 0,
                width: number(props.width, 100),
                height: number(props.height, 40),
            };
        case 'gridItem':
            return {
                x: 0,
                y: 0,
                width: number(props._gridItemWidth, 0),
                height: number(props._gridItemHeight, 0),
            };
        case 'grid':
        case 'scrollView':
            return {
                x: 0,
                y: 0,
                width: number(props._gridWidth, number(props.width, 0)),
                height: number(props.height, 0),
            };
        case 'stack':
            return {
                x: 0,
                y: 0,
                width: number(props._stackWidth, 0),
                height: number(props._stackHeight, 0),
            };
        case 'flex':
            return {
                x: 0,
                y: 0,
                width: number(props._flexWidth, 0),
                height: number(props._flexHeight, 0),
            };
        case 'tabs':
            return {
                x: 0,
                y: 0,
                width: number(props.width, 300),
                height: number(props.height, 200),
            };
        case 'carousel':
            return {
                x: 0,
                y: 0,
                width: number(props.width, 300),
                height: number(props.height, 180),
            };
        case 'collapse':
            return {
                x: 0,
                y: 0,
                width: number(props._collapseWidth, number(props.width, 300)),
                height: node.children.reduce(
                    (total, child) =>
                        total +
                        number(child.props._collapseHeaderHeight, 40) +
                        (child.props._expanded === true
                            ? number(
                                  child.props._collapseBodyHeight,
                                  number(child.props.height, 100),
                              )
                            : 0),
                    0,
                ),
            };
        case 'collapseItem':
            return {
                x: 0,
                y: 0,
                width: number(props._collapseWidth, 0),
                height:
                    number(props._collapseHeaderHeight, 40) +
                    (props._expanded === true
                        ? number(props._collapseBodyHeight, number(props.height, 100))
                        : 0),
            };
        case 'dialog':
            return {
                x: number(props._dialogPanelX, 0),
                y: number(props._dialogPanelY, 0),
                width: number(props.width, 420),
                height: number(props.height, 240),
            };
        case 'popoverContent':
            return {
                x: 0,
                y: 0,
                width: number(props.width, 0),
                height: number(props.height, 0),
            };
        case 'progress':
            if (props.type === 'circle') {
                const { width, height } = circleProgressGeometry(props);
                return { x: 0, y: 0, width, height };
            }
            return {
                x: 0,
                y: 0,
                width: number(props.width, 200),
                height: number(props.height, 12),
            };
        default: {
            const { width, height } = controlSize(node);
            return { x: 0, y: 0, width, height };
        }
    }
}

function createComponentGuideSnapshot(scene: SceneNode): ComponentGuideSnapshotEntry[] {
    const entries: ComponentGuideSnapshotEntry[] = [];
    const modal = activeDialog(scene);
    const visit = (node: SceneNode): void => {
        if (node.props.visible === false || (node.type === 'dialog' && node.props.open !== true))
            return;
        const inModal = !modal || node === modal || isDescendantOf(node, modal);
        const isModalAncestor = modal !== null && isDescendantOf(modal, node);
        if (modal && !inModal && !isModalAncestor) return;
        const size = inModal ? componentGuideSize(node) : null;
        if (
            size &&
            [size.x, size.y, size.width, size.height].every(Number.isFinite) &&
            size.width > 0 &&
            size.height > 0
        ) {
            const transform = nodeTransform(node);
            const candidate: HitCandidate = { node, transform, order: 0 };
            let bounds = visibleCandidateBounds(
                candidate,
                transformBounds(transform, size.x, size.y, size.width, size.height),
            );
            for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                const currentBounds = bounds;
                if (!currentBounds) break;
                if (ancestor.type === 'dialog') {
                    const headerHeight = ancestor.props.title == null ? 0 : 56;
                    const footerHeight = ancestor.props.footer === null ? 0 : 56;
                    const dialogBounds = transformBounds(
                        nodeTransform(ancestor),
                        number(ancestor.props._dialogPanelX, 0) + 12,
                        number(ancestor.props._dialogPanelY, 0) + headerHeight,
                        Math.max(0, number(ancestor.props.width, 420) - 24),
                        Math.max(
                            0,
                            number(ancestor.props.height, 240) - headerHeight - footerHeight,
                        ),
                    );
                    bounds = dialogBounds ? intersectBounds(currentBounds, dialogBounds) : null;
                    break;
                }
                if (ancestor.type === 'popoverContent') {
                    const popupBounds = transformBounds(
                        nodeTransform(ancestor),
                        0,
                        0,
                        number(ancestor.props.width, 0),
                        number(ancestor.props.height, 0),
                    );
                    bounds = popupBounds ? intersectBounds(currentBounds, popupBounds) : null;
                    break;
                }
            }
            if (bounds) {
                entries.push({
                    id: entries.length,
                    kind: node.type,
                    ...size,
                    transform,
                    clipBounds: [bounds.left, bounds.top, bounds.right, bounds.bottom],
                });
            }
        }
        node.children.forEach(visit);
    };
    visit(scene);
    return entries;
}

export function createHitSnapshot(
    scene: SceneNode,
    includeComponentGuides = false,
    includeTouchSliderRegions = true,
): HitSnapshot {
    const hitIndex = getHitIndex(scene);
    const entries: HitSnapshotEntry[] = [];
    const scrollRegions: Array<readonly [number, number, number, number]> = [];
    const touchSliderRegions: Array<readonly [number, number, number, number]> = [];
    for (const candidate of hitIndex.byNode.values()) {
        if (
            hitIndex.modal &&
            candidate.node !== hitIndex.modal.node &&
            !isDescendantOf(candidate.node, hitIndex.modal.node)
        )
            continue;
        if (
            candidate.node.type === 'dropdown' &&
            candidate.node.props.open === true &&
            candidate.node.props.disabled !== true
        ) {
            const metrics = dropdownMetrics(candidate.node.props);
            if (metrics.maxScroll > 0) {
                const { width } = controlSize(candidate.node);
                const bounds = visibleCandidateBounds(
                    candidate,
                    transformBounds(
                        candidate.transform,
                        0,
                        metrics.rowHeight + metrics.search,
                        width,
                        metrics.listHeight,
                    ),
                );
                if (bounds)
                    scrollRegions.push([bounds.left, bounds.top, bounds.right, bounds.bottom]);
            }
        }
        if (candidate.node.type === 'menu') {
            const metrics = menuMetrics(candidate.node.props as unknown as MenuDrawProps);
            if (metrics.maxScroll > 0) {
                const bounds = visibleCandidateBounds(candidate);
                if (bounds)
                    scrollRegions.push([bounds.left, bounds.top, bounds.right, bounds.bottom]);
            }
        }
        const key = candidate.node.props._key;
        const bounds = visibleCandidateBounds(candidate);
        if (
            includeTouchSliderRegions &&
            bounds &&
            isSliderKind(candidate.node.type) &&
            candidate.node.props.disabled !== true
        )
            touchSliderRegions.push([bounds.left, bounds.top, bounds.right, bounds.bottom]);
        if (typeof key !== 'string' || !bounds) continue;
        const cursor = hitCursor(candidate.node);
        entries.push({
            key,
            kind: candidate.node.type,
            bounds: [bounds.left, bounds.top, bounds.right, bounds.bottom],
            order: candidate.order,
            cursor,
            feedback:
                candidate.node.props._showPointerFeedback === true &&
                cursor !== null &&
                candidate.node.props.disabled !== true &&
                candidate.node.type !== 'customDraw' &&
                candidate.node.type !== 'canvasView',
            ...(typeof candidate.node.props._workerHitTestId === 'number'
                ? { hitTestId: candidate.node.props._workerHitTestId }
                : {}),
        });
    }
    return {
        revision: hitIndex.revision,
        entries,
        scrollRegions,
        touchSliderRegions,
        ...(includeComponentGuides ? { componentGuides: createComponentGuideSnapshot(scene) } : {}),
    };
}

export function findHit(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
): HitResult | null {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const pointX = ((clientX - rect.left) * canvas.width) / rect.width / core.pixelRatio;
    const pointY = ((clientY - rect.top) * canvas.height) / rect.height / core.pixelRatio;
    const hitIndex = getHitIndex(core.scene);
    const modal = hitIndex.modal;
    const candidates = [...hitIndex.index.queryPoint(pointX, pointY), ...hitIndex.unbounded].filter(
        (candidate) => !hitIndex.changed.has(candidate.node),
    );
    for (const { candidate, bounds } of hitIndex.changed.values()) {
        if (!bounds || containsPoint(bounds, pointX, pointY)) candidates.push(candidate);
    }
    candidates.sort((a, b) => a.order - b.order);

    for (let index = candidates.length - 1; index >= 0; index--) {
        const candidate = candidates[index];
        if (modal && candidate.node !== modal.node && !isDescendantOf(candidate.node, modal.node))
            continue;
        if (
            candidate.node.type !== 'dropdown' ||
            !candidate.node.props.open ||
            candidate.node.props.disabled
        )
            continue;
        if (
            candidates.some(({ node }) => {
                if (
                    node.type !== 'popoverContent' ||
                    popupLayer(node) <= popupLayer(candidate.node) ||
                    (modal && !isDescendantOf(node, modal.node))
                )
                    return false;
                const x = number(node.props._popupX, 0);
                const y = number(node.props._popupY, 0);
                return (
                    pointX >= x &&
                    pointX <= x + number(node.props.width, 0) &&
                    pointY >= y &&
                    pointY <= y + number(node.props.height, 0)
                );
            })
        )
            continue;
        if (!isWithinClip(core, canvas, clientX, clientY, candidate.node)) continue;
        const local = invertPoint(pointX, pointY, candidate.transform);
        if (!local) continue;
        const { width, height } = controlSize(candidate.node);
        const popupHeight = dropdownMetrics(candidate.node.props).popupHeight;
        if (
            local.x >= 0 &&
            local.x <= width &&
            local.y >= height &&
            local.y <= height + popupHeight
        ) {
            return { node: candidate.node, x: local.x, y: local.y };
        }
    }

    for (let index = candidates.length - 1; index >= 0; index--) {
        const candidate = candidates[index];
        if (modal && candidate.node !== modal.node && !isDescendantOf(candidate.node, modal.node))
            continue;
        if (!isWithinClip(core, canvas, clientX, clientY, candidate.node)) continue;
        const local = invertPoint(pointX, pointY, candidate.transform);
        if (!local) continue;
        if (candidate.node.type === 'alert') {
            const box = alertCloseBounds(candidate.node.props);
            if (
                local.x >= box.x &&
                local.x <= box.x + box.width &&
                local.y >= box.y &&
                local.y <= box.y + box.height
            )
                return { node: candidate.node, x: local.x, y: local.y };
            continue;
        }
        if (candidate.node.type === 'customDraw') {
            const { width, height } = controlSize(candidate.node);
            if (local.x < 0 || local.x > width || local.y < 0 || local.y > height) continue;
            const hitTest = candidate.node.props.hitTest;
            if (
                typeof hitTest === 'function' &&
                !(
                    hitTest as (
                        x: number,
                        y: number,
                        size: { width: number; height: number },
                    ) => boolean
                )(local.x, local.y, { width, height })
            )
                continue;
            return { node: candidate.node, x: local.x, y: local.y };
        }
        if (candidate.node.type === 'canvasView') {
            const source = candidate.node.props.source;
            const sourceWidth =
                typeof source === 'object' && source !== null && 'width' in source
                    ? number(source.width, 0)
                    : 0;
            const sourceHeight =
                typeof source === 'object' && source !== null && 'height' in source
                    ? number(source.height, 0)
                    : 0;
            if (!sourceWidth || !sourceHeight) continue;
            const { width, height } = controlSize(candidate.node);
            if (local.x < 0 || local.x > width || local.y < 0 || local.y > height) continue;
            const fit = candidate.node.props.fit ?? 'contain';
            if (fit === 'contain') {
                const scale = Math.min(width / sourceWidth, height / sourceHeight);
                const drawnWidth = sourceWidth * scale;
                const drawnHeight = sourceHeight * scale;
                const offsetX = (width - drawnWidth) / 2;
                const offsetY = (height - drawnHeight) / 2;
                if (
                    local.x < offsetX ||
                    local.x > offsetX + drawnWidth ||
                    local.y < offsetY ||
                    local.y > offsetY + drawnHeight
                )
                    continue;
            }
            return { node: candidate.node, x: local.x, y: local.y };
        }
        if (candidate.node.type === 'dialog') {
            return { node: candidate.node, x: local.x, y: local.y };
        }
        if (candidate.node.type === 'popoverContent') {
            if (
                local.x >= 0 &&
                local.x <= number(candidate.node.props.width, 0) &&
                local.y >= 0 &&
                local.y <= number(candidate.node.props.height, 0)
            )
                return { node: candidate.node, x: local.x, y: local.y };
            continue;
        }
        if (candidate.node.type === 'tabs') {
            const width = number(candidate.node.props.width, 300);
            const height = number(candidate.node.props.height, 200);
            if (local.x >= 0 && local.x <= width && local.y >= 0 && local.y <= height) {
                return { node: candidate.node, x: local.x, y: local.y };
            }
            continue;
        }
        if (candidate.node.type === 'carousel') {
            const width = number(candidate.node.props.width, 300);
            const height = number(candidate.node.props.height, 180);
            if (local.x >= 0 && local.x <= width && local.y >= 0 && local.y <= height) {
                return { node: candidate.node, x: local.x, y: local.y };
            }
            continue;
        }
        if (candidate.node.type === 'grid' || candidate.node.type === 'scrollView') {
            if (typeof candidate.node.props.height !== 'number') continue;
            const width = number(
                candidate.node.props._gridWidth,
                number(candidate.node.props.width, 0),
            );
            const height = number(candidate.node.props.height, 0);
            if (local.x >= 0 && local.x <= width && local.y >= 0 && local.y <= height) {
                return { node: candidate.node, x: local.x, y: local.y };
            }
            continue;
        }
        if (candidate.node.type === 'collapse') {
            const width = number(candidate.node.props.width, 300);
            const height = candidate.node.children.reduce(
                (total, child) =>
                    total +
                    number(child.props._collapseHeaderHeight, 40) +
                    (child.props._expanded ? number(child.props.height, 100) : 0),
                0,
            );
            if (local.x >= 0 && local.x <= width && local.y >= 0 && local.y <= height) {
                return { node: candidate.node, x: local.x, y: local.y };
            }
            continue;
        }
        const { width, height } = controlSize(candidate.node);
        const popupHeight =
            candidate.node.type === 'dropdown' && candidate.node.props.open
                ? dropdownMetrics(candidate.node.props).popupHeight
                : 0;
        if (local.x >= 0 && local.x <= width && local.y >= 0 && local.y <= height + popupHeight) {
            return { node: candidate.node, x: local.x, y: local.y };
        }
    }
    return null;
}

export function findCarouselControlHit(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
): { node: SceneNode; index: number } | null {
    const carousels = sceneNodesByType(core.scene, 'carousel').filter(hasVisibleAncestors);
    if (!carousels.length) return null;
    const dialogs = sceneNodesByType(core.scene, 'dialog').filter(
        (node) => node.props.open === true && hasVisibleAncestors(node),
    );
    const modal = dialogs[dialogs.length - 1];
    for (const node of carousels.reverse()) {
        if (modal && !isDescendantOf(node, modal)) continue;
        if (!isWithinClip(core, canvas, clientX, clientY, node)) continue;
        const point = localPoint(core, canvas, clientX, clientY, node);
        if (!point) continue;
        const width = number(node.props.width, 300);
        const height = number(node.props.height, 180);
        const count = node.children.filter((child) => child.type === 'carouselItem').length;
        const current = number(node.props._activeIndex, 0);
        const index = carouselControlIndex(
            node.props,
            point.x,
            point.y,
            count,
            current,
            width,
            height,
        );
        if (index !== undefined) return { node, index };
    }
    return null;
}

export function findGridScrollbarHit(
    core: EngineCore,
    canvas: CanvasEventTarget,
    clientX: number,
    clientY: number,
): { node: SceneNode; pointerY: number; scrollTop: number } | null {
    const grids = sceneNodesByType(core.scene, 'grid', 'scrollView').filter(
        (node) => typeof node.props.height === 'number' && hasVisibleAncestors(node),
    );
    if (!grids.length) return null;
    const modal = activeDialog(core.scene);
    for (const grid of grids.reverse()) {
        if (modal && !isDescendantOf(grid, modal)) continue;
        if (!isWithinClip(core, canvas, clientX, clientY, grid)) continue;
        const point = localPoint(core, canvas, clientX, clientY, grid);
        if (!point) continue;
        const metrics = gridScrollbarMetrics(grid.props);
        if (
            metrics.maxScroll <= 0 ||
            point.x < metrics.trackX ||
            point.x > metrics.width ||
            point.y < metrics.thumbY ||
            point.y > metrics.thumbY + metrics.thumbHeight
        )
            continue;
        return {
            node: grid,
            pointerY: point.y,
            scrollTop: number(grid.props._scrollTop, 0),
        };
    }
    return null;
}
import {
    isButtonKind,
    isSliderKind,
    isSwitchKind,
    isRadioKind,
    isCheckboxKind,
} from '../components/shared';
