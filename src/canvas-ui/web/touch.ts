import { number } from '../components/draw-utils';
import { isSliderKind } from '../components/shared';
import type { CanvasEngine } from '../engine';
import { isDescendantOf } from '../engine/nodes';
import type { SceneNode } from '../scene';
import type { CanvasPointerEvent } from '../types';

type WebTouchEngine = Pick<
    CanvasEngine,
    | 'pointerHitTest'
    | 'pointerHitsControl'
    | 'pointerLocalPoint'
    | 'scrollNodeAt'
    | 'stepCarousel'
    | 'pointerDown'
    | 'pointerMove'
    | 'pointerUp'
    | 'scene'
>;

export function createWebTouch(engine: WebTouchEngine) {
    let gesture: {
        down: CanvasPointerEvent;
        scroll: SceneNode | null;
        carousel: { node: SceneNode; x: number; y: number } | null;
        lastY: number;
        mode: 'pending' | 'scroll' | 'carousel';
    } | null = null;

    return {
        down(event: CanvasPointerEvent): void {
            if (!gesture && !engine.pointerHitsControl(event)) {
                const hit = engine.pointerHitTest(event)?.node;
                let scroll: SceneNode | null = null;
                let carousel: SceneNode | null = null;
                if (
                    hit &&
                    !isSliderKind(hit.type) &&
                    !['dropdown', 'menu', 'glassTabs', 'video', 'canvasView'].includes(hit.type)
                ) {
                    for (let node: SceneNode | null = hit; node; node = node.parent) {
                        if (
                            !scroll &&
                            (node.type === 'grid' || node.type === 'scrollView') &&
                            typeof node.props.height === 'number' &&
                            number(node.props._gridContentHeight, node.props.height) >
                                node.props.height
                        )
                            scroll = node;
                        if (
                            !carousel &&
                            ['carousel', 'text', 'image', 'icon'].includes(hit.type) &&
                            hit.props.disabled !== true &&
                            node.type === 'carousel' &&
                            node.props.disabled !== true &&
                            node.children.filter((child) => child.type === 'carouselItem').length >
                                1
                        )
                            carousel = node;
                    }
                }
                const point = carousel && engine.pointerLocalPoint(event, carousel);
                if (scroll || (carousel && point)) {
                    gesture = {
                        down: event,
                        scroll,
                        carousel: carousel && point ? { node: carousel, ...point } : null,
                        lastY: event.clientY,
                        mode: 'pending',
                    };
                    return;
                }
            }
            engine.pointerDown(event);
        },
        move(event: CanvasPointerEvent): void {
            if (!gesture || gesture.down.pointerId !== event.pointerId) {
                engine.pointerMove(event);
                return;
            }
            if (
                (gesture.scroll && !isDescendantOf(gesture.scroll, engine.scene)) ||
                (gesture.carousel && !isDescendantOf(gesture.carousel.node, engine.scene))
            ) {
                gesture = null;
                return;
            }
            const dx = event.clientX - gesture.down.clientX;
            const dy = event.clientY - gesture.down.clientY;
            if (gesture.mode === 'pending') {
                if (Math.hypot(dx, dy) <= 5) return;
                const start = gesture.carousel;
                const point = start && engine.pointerLocalPoint(event, start.node);
                const vertical = start?.node.props.vertical === true;
                const primary =
                    point && start ? (vertical ? point.y - start.y : point.x - start.x) : 0;
                const cross =
                    point && start ? (vertical ? point.x - start.x : point.y - start.y) : 0;
                if (start && Math.abs(primary) > Math.abs(cross)) gesture.mode = 'carousel';
                else if (gesture.scroll && Math.abs(dy) >= Math.abs(dx)) gesture.mode = 'scroll';
                else {
                    engine.pointerDown(gesture.down);
                    gesture = null;
                    engine.pointerMove(event);
                    return;
                }
            }
            if (gesture.mode === 'carousel') {
                event.preventDefault();
            } else if (gesture.scroll) {
                engine.scrollNodeAt(
                    {
                        currentTarget: gesture.down.currentTarget,
                        clientX: gesture.down.clientX,
                        clientY: gesture.down.clientY,
                        deltaY: gesture.lastY - event.clientY,
                        preventDefault: event.preventDefault,
                    },
                    gesture.scroll,
                );
                gesture.lastY = event.clientY;
            }
        },
        up(event: CanvasPointerEvent, cancelled = false): void {
            if (!gesture || gesture.down.pointerId !== event.pointerId) {
                engine.pointerUp(event, cancelled);
                return;
            }
            const finished = gesture;
            gesture = null;
            if (cancelled) return;
            if (
                (finished.scroll && !isDescendantOf(finished.scroll, engine.scene)) ||
                (finished.carousel && !isDescendantOf(finished.carousel.node, engine.scene))
            )
                return;
            if (finished.mode === 'pending') {
                engine.pointerDown(finished.down);
                engine.pointerUp(event);
            } else if (finished.mode === 'carousel' && finished.carousel) {
                const start = finished.carousel;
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
        },
        hasPending(pointerId: number): boolean {
            return gesture?.down.pointerId === pointerId;
        },
        clear(): void {
            gesture = null;
        },
    };
}
