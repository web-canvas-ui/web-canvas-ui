import { nativePointInsideClip, type NativeClip } from './scene';
import { nativeLocalPoint } from './transform';
import type { Transform } from '../types';

export interface NativeCarouselTouchRegion {
    key: string;
    x: number;
    y: number;
    width: number;
    height: number;
    vertical: boolean;
    transform?: Transform;
    clip?: NativeClip;
    step(direction: -1 | 1): void;
}

export interface NativeCarouselTouch {
    region: NativeCarouselTouchRegion;
    identifier: string;
    pageX: number;
    pageY: number;
    active: boolean;
}

export function startNativeCarouselTouch(
    regions: readonly NativeCarouselTouchRegion[],
    x: number,
    y: number,
    pageX: number,
    pageY: number,
    identifier: string,
): NativeCarouselTouch | null {
    for (let index = regions.length - 1; index >= 0; index--) {
        const region = regions[index];
        const point = nativeLocalPoint(x, y, region.transform);
        if (
            point &&
            nativePointInsideClip(region.clip, x, y) &&
            point.x >= region.x &&
            point.x <= region.x + region.width &&
            point.y >= region.y &&
            point.y <= region.y + region.height
        )
            return { region, identifier, pageX, pageY, active: false };
    }
    return null;
}

export function nativeCarouselTouchDelta(touch: NativeCarouselTouch, pageX: number, pageY: number) {
    const transform = touch.region.transform;
    const delta = nativeLocalPoint(
        pageX - touch.pageX,
        pageY - touch.pageY,
        transform && [transform[0], transform[1], transform[2], transform[3], 0, 0],
    );
    if (!delta) return null;
    return touch.region.vertical
        ? { primary: delta.y, cross: delta.x }
        : { primary: delta.x, cross: delta.y };
}

export function nativeCarouselTouchDirection(
    touch: NativeCarouselTouch,
    pageX: number,
    pageY: number,
): -1 | 1 | null {
    const delta = nativeCarouselTouchDelta(touch, pageX, pageY);
    const size = touch.region.vertical ? touch.region.height : touch.region.width;
    if (
        !delta ||
        Math.abs(delta.primary) < Math.max(12, Math.min(40, size * 0.15)) ||
        Math.abs(delta.primary) <= Math.abs(delta.cross)
    )
        return null;
    return delta.primary < 0 ? 1 : -1;
}
