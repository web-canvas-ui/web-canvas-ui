import { number } from '../components/draw-utils';
import type { SceneNode } from '../scene';
import type { Transform } from '../types';
import {
    activeDialog,
    controlSize,
    hasVisibleAncestors,
    isDescendantOf,
    textControlLayout,
} from './nodes';
import { nodeTransform } from './transform';
import { canvasPoint, findHit, isWithinClip } from './hit-test';
import type { EngineCore, EngineState } from './state';

type Bounds = { left: number; top: number; right: number; bottom: number };

function nodeBounds(node: SceneNode): Bounds | null {
    let bounds: Bounds | null = null;
    const visit = (item: SceneNode) => {
        if (item.props.visible === false || item.type === 'popoverContent') return;
        if (item.children.length) {
            item.children.forEach(visit);
            return;
        }
        const transform = nodeTransform(item);
        const radius = item.type === 'circle' ? number(item.props.radius, 10) : 0;
        const size = radius ? { width: radius * 2, height: radius * 2 } : controlSize(item);
        if (size.width <= 0 || size.height <= 0) return;
        const x = radius ? -radius : 0;
        const y = radius ? -radius : 0;
        const [a, b, c, d, e, f] = transform;
        for (const [px, py] of [
            [x, y],
            [x + size.width, y],
            [x, y + size.height],
            [x + size.width, y + size.height],
        ]) {
            const wx = a * px + c * py + e;
            const wy = b * px + d * py + f;
            if (!bounds) bounds = { left: wx, right: wx, top: wy, bottom: wy };
            else {
                bounds.left = Math.min(bounds.left, wx);
                bounds.right = Math.max(bounds.right, wx);
                bounds.top = Math.min(bounds.top, wy);
                bounds.bottom = Math.max(bounds.bottom, wy);
            }
        }
    };
    visit(node);
    return bounds;
}

export function updatePopupPositions(core: EngineCore): boolean {
    const canvasWidth = core.context.canvas.width / core.pixelRatio;
    const canvasHeight = core.context.canvas.height / core.pixelRatio;
    const modal = activeDialog(core.scene);
    let changed = false;
    let layer = 0;
    core.scene.traverse((node) => {
        if (node.type !== 'tooltip' && node.type !== 'popover') return;
        const [trigger, content] = node.children;
        if (!trigger || !content) return;
        layer += 1;
        const anchor = nodeBounds(trigger);
        const anchorTransform: Transform = anchor
            ? [1, 0, 0, 1, anchor.left, anchor.top]
            : [1, 0, 0, 1, 0, 0];
        const visible =
            node.props._popupOpen === true &&
            node.props.disabled !== true &&
            hasVisibleAncestors(node) &&
            !!anchor &&
            anchor.right > 0 &&
            anchor.bottom > 0 &&
            anchor.left < canvasWidth &&
            anchor.top < canvasHeight &&
            textControlLayout(
                trigger,
                {
                    width: anchor.right - anchor.left,
                    height: anchor.bottom - anchor.top,
                    transform: anchorTransform,
                    visible: true,
                },
                modal,
            ).visible;
        if (!visible || !anchor) {
            if (content.props.visible !== false) {
                content.setProps({ visible: false });
                changed = true;
            }
            return;
        }
        const width = number(content.props.width, 0);
        const height = number(content.props.height, 0);
        const gap = 6;
        let placement = node.props.placement ?? (node.type === 'tooltip' ? 'top' : 'bottom');
        if (
            placement === 'top' &&
            anchor.top - gap - height < 0 &&
            anchor.bottom + gap + height <= canvasHeight
        )
            placement = 'bottom';
        else if (
            placement === 'bottom' &&
            anchor.bottom + gap + height > canvasHeight &&
            anchor.top - gap - height >= 0
        )
            placement = 'top';
        else if (
            placement === 'left' &&
            anchor.left - gap - width < 0 &&
            anchor.right + gap + width <= canvasWidth
        )
            placement = 'right';
        else if (
            placement === 'right' &&
            anchor.right + gap + width > canvasWidth &&
            anchor.left - gap - width >= 0
        )
            placement = 'left';
        const desiredX =
            placement === 'left'
                ? anchor.left - gap - width
                : placement === 'right'
                  ? anchor.right + gap
                  : (anchor.left + anchor.right - width) / 2;
        const desiredY =
            placement === 'top'
                ? anchor.top - gap - height
                : placement === 'bottom'
                  ? anchor.bottom + gap
                  : (anchor.top + anchor.bottom - height) / 2;
        const x = Math.max(0, Math.min(Math.max(0, canvasWidth - width), desiredX));
        const y = Math.max(0, Math.min(Math.max(0, canvasHeight - height), desiredY));
        if (
            content.props.visible !== true ||
            content.props._popupX !== x ||
            content.props._popupY !== y ||
            content.props._popupLayer !== layer
        ) {
            content.setProps({ visible: true, _popupX: x, _popupY: y, _popupLayer: layer });
            changed = true;
        }
    });
    return changed;
}

function popupKey(node: SceneNode): string | null {
    return typeof node.props._popupStateKey === 'string' ? node.props._popupStateKey : null;
}

export function setPopupOpen(
    core: EngineCore,
    state: EngineState,
    node: SceneNode,
    open: boolean,
): void {
    const key = popupKey(node);
    if (!key || node.props._popupOpen === open || (open && node.props.disabled === true)) return;
    if (node.props._popupControlled !== true) {
        state.popupOpen.set(key, open);
        core.refreshVirtualGrids();
    }
    if (typeof node.props.onOpenChange === 'function') node.props.onOpenChange(open);
}

function popupByKey(core: EngineCore, key: string): SceneNode | null {
    let found: SceneNode | null = null;
    core.scene.traverse((node) => {
        if ((node.type === 'popover' || node.type === 'tooltip') && popupKey(node) === key)
            found = node;
    });
    return found;
}

function clearCloseTimer(state: EngineState, key: string): void {
    const timer = state.popupCloseTimers.get(key);
    if (timer !== undefined) clearTimeout(timer);
    state.popupCloseTimers.delete(key);
}

function scheduleClose(core: EngineCore, state: EngineState, node: SceneNode): void {
    const key = popupKey(node);
    if (!key) return;
    clearCloseTimer(state, key);
    state.popupCloseTimers.set(
        key,
        setTimeout(() => {
            state.popupCloseTimers.delete(key);
            const current = popupByKey(core, key);
            if (current && !state.popupFocus.has(key) && !state.hoveredPopups.has(key))
                setPopupOpen(core, state, current, false);
        }, 120),
    );
}

export function popupForNode(node: SceneNode): SceneNode | null {
    let current: SceneNode | null = node;
    while (current?.parent) {
        const parent: SceneNode = current.parent;
        if (
            (parent.type === 'tooltip' || parent.type === 'popover') &&
            parent.children[0] === current
        )
            return parent;
        if (
            current.type === 'popoverContent' &&
            (parent.type === 'tooltip' || parent.type === 'popover')
        )
            return parent;
        current = parent;
    }
    return null;
}

export function popupFocusChange(
    core: EngineCore,
    state: EngineState,
    target: SceneNode,
    focused: boolean,
): void {
    let node = popupForNode(target);
    while (node) {
        const key = popupKey(node);
        if (key) {
            if (focused) {
                state.popupFocus.add(key);
                clearCloseTimer(state, key);
                if (
                    !state.restoringPopupFocus &&
                    (node.type === 'tooltip' || node.props.trigger === 'hover')
                )
                    setPopupOpen(core, state, node, true);
            } else {
                state.popupFocus.delete(key);
                if (node.type === 'tooltip' || node.props.trigger === 'hover')
                    scheduleClose(core, state, node);
            }
        }
        node = popupForNode(node);
    }
}

function popupAt(
    core: EngineCore,
    canvas: HTMLCanvasElement,
    clientX: number,
    clientY: number,
): SceneNode | null {
    const point = canvasPoint(core, canvas, clientX, clientY);
    if (!point) return null;
    const hit = findHit(core, canvas, clientX, clientY);
    if (hit) {
        const popup = popupForNode(hit.node);
        if (popup) return popup;
    }
    const candidates: SceneNode[] = [];
    core.scene.traverse((node) => {
        if ((node.type === 'tooltip' || node.type === 'popover') && hasVisibleAncestors(node))
            candidates.push(node);
    });
    for (const node of candidates.reverse()) {
        const trigger = node.children[0];
        if (
            !trigger ||
            (hit &&
                hit.node !== trigger &&
                !isDescendantOf(hit.node, trigger) &&
                !isDescendantOf(trigger, hit.node))
        )
            continue;
        const bounds = nodeBounds(trigger);
        if (!bounds || !isWithinClip(core, canvas, clientX, clientY, trigger)) continue;
        if (
            point.x >= bounds.left &&
            point.x <= bounds.right &&
            point.y >= bounds.top &&
            point.y <= bounds.bottom
        )
            return node;
    }
    return null;
}

export function popupPointerMove(
    core: EngineCore,
    state: EngineState,
    canvas: HTMLCanvasElement,
    x: number,
    y: number,
): void {
    let popup = popupAt(core, canvas, x, y);
    const next = new Map<string, SceneNode>();
    while (popup) {
        const key = popupKey(popup);
        if (key) next.set(key, popup);
        popup = popupForNode(popup);
    }
    for (const key of state.hoveredPopups) {
        if (next.has(key)) continue;
        const previous = popupByKey(core, key);
        if (previous && (previous.type === 'tooltip' || previous.props.trigger === 'hover'))
            scheduleClose(core, state, previous);
    }
    const previous = new Set(state.hoveredPopups);
    state.hoveredPopups.clear();
    for (const [key, node] of next) {
        state.hoveredPopups.add(key);
        if (node.type === 'tooltip' || node.props.trigger === 'hover') {
            clearCloseTimer(state, key);
            if (!previous.has(key)) setPopupOpen(core, state, node, true);
        }
    }
}

export function popupPointerLeave(core: EngineCore, state: EngineState): void {
    for (const key of state.hoveredPopups) {
        const previous = popupByKey(core, key);
        if (previous && (previous.type === 'tooltip' || previous.props.trigger === 'hover'))
            scheduleClose(core, state, previous);
    }
    state.hoveredPopups.clear();
}

export function popupPointerDown(
    core: EngineCore,
    state: EngineState,
    canvas: HTMLCanvasElement,
    x: number,
    y: number,
): void {
    const selected = popupAt(core, canvas, x, y);
    const hit = findHit(core, canvas, x, y);
    const open: SceneNode[] = [];
    core.scene.traverse((node) => {
        if ((node.type === 'tooltip' || node.type === 'popover') && node.props._popupOpen === true)
            open.push(node);
    });
    for (const node of open.reverse()) {
        if (node !== selected && (!selected || !isDescendantOf(selected, node)))
            setPopupOpen(core, state, node, false);
    }
    if (
        selected?.type === 'popover' &&
        selected.props.trigger !== 'hover' &&
        selected.children[0]?.props.disabled !== true &&
        (!hit ||
            hit.node === selected.children[0] ||
            isDescendantOf(hit.node, selected.children[0]))
    )
        setPopupOpen(core, state, selected, selected.props._popupOpen !== true);
}

export function closePopups(core: EngineCore, state: EngineState): boolean {
    const open: SceneNode[] = [];
    core.scene.traverse((node) => {
        if ((node.type === 'tooltip' || node.type === 'popover') && node.props._popupOpen === true)
            open.push(node);
    });
    for (const node of open.reverse()) setPopupOpen(core, state, node, false);
    return open.length > 0;
}
