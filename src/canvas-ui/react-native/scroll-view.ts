import { sceneNodeBox } from '../engine/scroll-view';
import { multiplyTransform } from '../engine/transform';
import { SceneNode } from '../scene';
import { IDENTITY_TRANSFORM, type Transform } from '../types';
import type { NativeCanvasNode } from './scene';
import { composeNativeTransforms } from './transform';

export function nativeGridViewportBounds(
    width: number,
    height: number,
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number,
): { x: number; y: number; width: number; height: number } | null {
    if (scaleX === 0 || scaleY === 0) return null;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const points = [
        [0, 0],
        [width, 0],
        [0, height],
        [width, height],
    ].map(([px, py]) => ({
        x: ((px - x) * cos + (py - y) * sin) / scaleX,
        y: (-(px - x) * sin + (py - y) * cos) / scaleY,
    }));
    const left = Math.min(...points.map((point) => point.x));
    const top = Math.min(...points.map((point) => point.y));
    return {
        x: left,
        y: top,
        width: Math.max(...points.map((point) => point.x)) - left,
        height: Math.max(...points.map((point) => point.y)) - top,
    };
}

export function nativeScrollbarPaint(
    value: unknown,
    fallback: string,
    width: number,
    height: number,
): { color?: string; gradient?: string } {
    if (value === undefined) return { color: fallback };
    if (typeof value === 'string') return { color: value };
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'linear' ||
        !('stops' in value) ||
        !Array.isArray(value.stops) ||
        value.stops.length === 0
    )
        throw new TypeError('Scrollbar paint must be a color or a linear gradient with stops.');
    const stops: { offset: number; color: string }[] = value.stops.map((stop: unknown) => {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            !('offset' in stop) ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            !('color' in stop) ||
            typeof stop.color !== 'string'
        )
            throw new TypeError(
                'Scrollbar gradient stops require a color and an offset from 0 to 1.',
            );
        return { offset: stop.offset, color: stop.color };
    });
    const direction = 'direction' in value ? value.direction : undefined;
    if (
        direction !== undefined &&
        direction !== 'vertical' &&
        direction !== 'horizontal' &&
        direction !== 'diagonal'
    )
        throw new TypeError(
            'Scrollbar gradient direction must be vertical, horizontal, or diagonal.',
        );
    stops.sort((a, b) => a.offset - b.offset);
    if (stops.length === 1) stops.push(stops[0]);
    const angle =
        direction === 'horizontal'
            ? 90
            : direction === 'diagonal'
              ? 180 - (Math.atan2(width, height) * 180) / Math.PI
              : 180;
    return {
        gradient: `linear-gradient(${angle}deg, ${stops
            .map((stop) => `${stop.color} ${stop.offset * 100}%`)
            .join(', ')})`,
    };
}

export function nativeContentHeight(nodes: NativeCanvasNode[]): number {
    let bottom = 0;
    const visit = (node: NativeCanvasNode, parent: Transform) => {
        if (node.hidden || node.props.visible === false || node.type === 'dialog') return;
        const transform = multiplyTransform(
            node.transform ? composeNativeTransforms(parent, node.transform) : parent,
            node.transformedGroup || (node.type === 'scrollView' && !node.gridViewport)
                ? node.props
                : { x: node.props.x, y: node.props.y },
        );
        if (node.transformedGroup) {
            for (const child of node.children ?? []) visit(child, transform);
            return;
        }
        const props = {
            ...node.props,
            _textWidth:
                typeof node.props._availableWidth === 'number' ? node.props._availableWidth : 100,
            _textHeight:
                typeof node.props._availableHeight === 'number' ? node.props._availableHeight : 40,
        };
        const box = sceneNodeBox(new SceneNode(node.type, props));
        if (!box) return;
        const [, b, , d, , f] = transform;
        for (const x of [box.x, box.x + box.width])
            for (const y of [box.y, box.y + box.height])
                bottom = Math.max(bottom, b * x + d * y + f);
    };
    for (const node of nodes) visit(node, IDENTITY_TRANSFORM);
    return bottom;
}
