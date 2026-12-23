import { number } from '../components/draw-utils';
import { isSliderKind } from '../components/shared';
import type { CanvasEngine } from '../engine';
import type { SceneNode } from '../scene';
import type { CanvasPointerEvent } from '../types';

type TouchEngine = Pick<
    CanvasEngine,
    | 'pointerHitTest'
    | 'pointerHitsControl'
    | 'pointerLocalPoint'
    | 'scrollNodeAt'
    | 'stepCarousel'
    | 'pointerDown'
    | 'pointerMove'
    | 'pointerUp'
>;

function scrollTarget(hit: SceneNode | null): SceneNode | null {
    if (
        !hit ||
        isSliderKind(hit.type) ||
        ['dropdown', 'menu', 'glassTabs', 'video', 'canvasView'].includes(hit.type)
    )
        return null;
    let node: SceneNode | null = hit;
    while (node) {
        if (
            (node.type === 'grid' || node.type === 'scrollView') &&
            typeof node.props.height === 'number' &&
            number(node.props._gridContentHeight, node.props.height) > node.props.height
        )
            return node;
        node = node.parent;
    }
    return null;
}

function carouselTarget(hit: SceneNode | null): SceneNode | null {
    if (
        !hit ||
        hit.props.disabled === true ||
        !['carousel', 'text', 'image', 'icon'].includes(hit.type)
    )
        return null;
    let node: SceneNode | null = hit;
    while (node && node.type !== 'carousel') node = node.parent;
    return node &&
        node.props.disabled !== true &&
        node.children.filter((child) => child.type === 'carouselItem').length > 1
        ? node
        : null;
}

export function createUniTouchScroll(getEngine: () => TouchEngine | null) {
    let pending: {
        down: CanvasPointerEvent;
        scroll: SceneNode | null;
        carousel: { node: SceneNode; x: number; y: number } | null;
        lastY: number;
        mode: 'pending' | 'scroll' | 'carousel';
    } | null = null;

    return {
        down(event: CanvasPointerEvent): void {
            const engine = getEngine();
            if (!engine) return;
            if (!pending && !engine.pointerHitsControl(event)) {
                const hit = engine.pointerHitTest(event)?.node ?? null;
                const scroll = scrollTarget(hit);
                const node = carouselTarget(hit);
                const point = node && engine.pointerLocalPoint(event, node);
                const carousel = node && point ? { node, ...point } : null;
                if (scroll || carousel) {
                    pending = {
                        down: event,
                        scroll,
                        carousel,
                        lastY: event.clientY,
                        mode: 'pending',
                    };
                    return;
                }
            }
            engine.pointerDown(event);
        },
        move(event: CanvasPointerEvent): void {
            const engine = getEngine();
            if (!engine) return;
            if (!pending || pending.down.pointerId !== event.pointerId) {
                engine.pointerMove(event);
                return;
            }
            const dx = event.clientX - pending.down.clientX;
            const dy = event.clientY - pending.down.clientY;
            if (pending.mode === 'pending') {
                if (Math.hypot(dx, dy) <= 5) return;
                const start = pending.carousel;
                const point = start && engine.pointerLocalPoint(event, start.node);
                const localX = point && start ? point.x - start.x : 0;
                const localY = point && start ? point.y - start.y : 0;
                const vertical = start?.node.props.vertical === true;
                const primary = vertical ? localY : localX;
                const cross = vertical ? localX : localY;
                if (start && Math.abs(primary) > Math.abs(cross)) {
                    pending.mode = 'carousel';
                } else if (pending.scroll && Math.abs(dy) >= Math.abs(dx)) {
                    pending.mode = 'scroll';
                } else {
                    engine.pointerDown(pending.down);
                    pending = null;
                    engine.pointerMove(event);
                    return;
                }
            }
            if (pending.mode === 'carousel') {
                event.preventDefault();
                return;
            }
            if (pending.scroll) {
                engine.scrollNodeAt(
                    {
                        currentTarget: pending.down.currentTarget,
                        clientX: pending.down.clientX,
                        clientY: pending.down.clientY,
                        deltaY: pending.lastY - event.clientY,
                        preventDefault: event.preventDefault,
                    },
                    pending.scroll,
                );
                pending.lastY = event.clientY;
            }
        },
        up(event: CanvasPointerEvent | null, cancelled = false): void {
            const engine = getEngine();
            if (!engine) {
                pending = null;
                return;
            }
            if (pending && (!event || pending.down.pointerId === event.pointerId)) {
                const gesture = pending;
                pending = null;
                if (cancelled || !event) return;
                if (gesture.mode === 'pending') {
                    engine.pointerDown(gesture.down);
                    engine.pointerUp(event);
                } else if (gesture.mode === 'carousel' && gesture.carousel) {
                    const start = gesture.carousel;
                    const point = engine.pointerLocalPoint(event, start.node);
                    if (!point) return;
                    const vertical = start.node.props.vertical === true;
                    const primary = vertical ? point.y - start.y : point.x - start.x;
                    const cross = vertical ? point.x - start.x : point.y - start.y;
                    const size = number(
                        start.node.props[vertical ? 'height' : 'width'],
                        vertical ? 180 : 300,
                    );
                    if (
                        Math.abs(primary) >= Math.max(12, Math.min(40, size * 0.15)) &&
                        Math.abs(primary) > Math.abs(cross)
                    ) {
                        engine.stepCarousel(start.node, primary < 0 ? 1 : -1);
                        event.preventDefault();
                    }
                }
            } else if (event) {
                engine.pointerUp(event, cancelled);
            }
        },
        clear(): void {
            pending = null;
        },
    };
}
