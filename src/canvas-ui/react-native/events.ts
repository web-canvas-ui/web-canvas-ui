import type { CanvasUIEvent, CanvasUIEventTarget, Transform } from '../types';
import { number } from '../components/draw-utils';
import {
    nativePointInsideClip,
    type NativeCanvasFrame,
    type NativeCanvasNode,
    type NativeClip,
} from './scene';
import { nativeLocalPoint } from './transform';

interface Target extends CanvasUIEventTarget {
    identity: string;
}

interface Hit {
    target: Target;
    localX: number;
    localY: number;
}

interface Region {
    order: number;
    x: number;
    y: number;
    width: number;
    height: number;
    hidden?: boolean;
    clip?: NativeClip;
    transform?: Transform;
}

function eventTarget(node: NativeCanvasNode): Target | null {
    const target = node.props._nativeEventTarget;
    if (
        typeof target !== 'object' ||
        target === null ||
        !('type' in target) ||
        typeof target.type !== 'string' ||
        !('identity' in target) ||
        typeof target.identity !== 'string' ||
        !('key' in target) ||
        (typeof target.key !== 'string' && target.key !== null)
    )
        return null;
    return target as Target;
}

export function hitNativeCanvas(
    nodes: readonly NativeCanvasNode[],
    frame: NativeCanvasFrame,
    x: number,
    y: number,
): Hit | null {
    const regions: Region[] = [
        ...frame.buttons,
        ...frame.switches,
        ...frame.sliders,
        ...frame.choices,
        ...frame.inputs,
        ...frame.dropdowns,
        ...frame.datePickers,
    ];
    nodes.forEach((node, order) => {
        const target = eventTarget(node);
        if (
            !target ||
            node.hidden ||
            node.props.visible === false ||
            !(
                node.type === 'scrollView' ||
                node.type === 'grid' ||
                node.type === 'upload' ||
                (node.type === 'video' && node.props.controls === true) ||
                (node.type === 'rect' &&
                    ['carousel', 'tabs', 'collapse', 'glassTabs', 'menu'].includes(target.type))
            )
        )
            return;
        regions.push({
            order,
            x: number(node.props.x, 0),
            y: number(node.props.y, 0),
            width: number(node.props.width, 0),
            height: number(node.props.height, 0),
            clip: node.clip,
            transform: node.transform,
        });
    });
    regions.sort((a, b) => b.order - a.order);
    for (const region of regions) {
        const node = nodes[region.order];
        const target = node && eventTarget(node);
        if (
            !node ||
            !target ||
            node.hidden ||
            region.hidden ||
            !nativePointInsideClip(region.clip, x, y)
        )
            continue;
        const point = nativeLocalPoint(x, y, region.transform);
        if (
            !point ||
            point.x < region.x ||
            point.x > region.x + region.width ||
            point.y < region.y ||
            point.y > region.y + region.height
        )
            continue;
        const origin = node.props._nativeEventOrigin;
        const originX =
            typeof origin === 'object' && origin !== null && 'x' in origin
                ? number(origin.x, region.x)
                : number(node.props.x, region.x);
        const originY =
            typeof origin === 'object' && origin !== null && 'y' in origin
                ? number(origin.y, region.y)
                : number(node.props.y, region.y);
        return { target, localX: point.x - originX, localY: point.y - originY };
    }
    return null;
}

export class NativeEventSequence {
    private readonly pointers = new Map<
        number,
        { x: number; y: number; identity: string | null; eligible: boolean }
    >();

    clear(): void {
        this.pointers.clear();
    }

    pointer(
        type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
        pointerId: number,
        x: number,
        y: number,
        hit: Hit | null,
        emit: (event: CanvasUIEvent) => void,
    ): void {
        const target = hit ? { type: hit.target.type, key: hit.target.key } : null;
        const event = { type, pointerId, x, y, target, localX: hit?.localX, localY: hit?.localY };
        if (type === 'pointerdown')
            this.pointers.set(pointerId, {
                x,
                y,
                identity: hit?.target.identity ?? null,
                eligible: true,
            });
        const sequence = this.pointers.get(pointerId);
        if (sequence && Math.hypot(x - sequence.x, y - sequence.y) > 8) sequence.eligible = false;
        emit(event);
        if (type === 'pointerup' || type === 'pointercancel') {
            this.pointers.delete(pointerId);
            if (
                type === 'pointerup' &&
                sequence?.eligible &&
                sequence.identity === (hit?.target.identity ?? null)
            )
                emit({ ...event, type: 'click' });
        }
    }
}
