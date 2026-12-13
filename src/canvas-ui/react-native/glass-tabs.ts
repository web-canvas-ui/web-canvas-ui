import type { NativeButtonHitRegion, NativeGlassTab } from './scene';
import { nativeLocalPoint, nativePoint } from './transform';
import { nativePointInsideClip } from './scene';

export interface NativeGlassTabsDrag {
    tab: NativeGlassTab;
    button: NativeButtonHitRegion;
    startX: number;
    startY: number;
    pageX: number;
    pageY: number;
    identifier: string;
    moved: boolean;
}

export function startNativeGlassTabsDrag(
    button: NativeButtonHitRegion,
    x: number,
    y: number,
    pageX: number,
    pageY: number,
    identifier: string,
): NativeGlassTabsDrag | null {
    if (!button.glassTab || button.disabled) return null;
    return {
        tab: button.glassTab,
        button,
        startX: x,
        startY: y,
        pageX,
        pageY,
        identifier,
        moved: false,
    };
}

export function nativeGlassTabsDragPoint(drag: NativeGlassTabsDrag, pageX: number, pageY: number) {
    const transform = drag.button.transform;
    const delta = nativeLocalPoint(
        pageX - drag.pageX,
        pageY - drag.pageY,
        transform && [transform[0], transform[1], transform[2], transform[3], 0, 0],
    );
    if (!delta) return null;
    return { x: drag.startX + delta.x, y: drag.startY + delta.y };
}

export function nativeGlassTabsDragPosition(drag: NativeGlassTabsDrag, x: number): number {
    const { tab } = drag;
    return Math.max(0, Math.min(tab.count - 1, ((x - tab.x) / tab.width) * tab.count - 0.5));
}

export function nativeGlassTabsDropIndex(
    drag: NativeGlassTabsDrag,
    x: number,
    y: number,
): number | undefined {
    const { tab, button } = drag;
    if (x < tab.x || x >= tab.x + tab.width || y < tab.y || y > tab.y + tab.height)
        return undefined;
    const point = button.transform ? nativePoint(x, y, button.transform) : { x, y };
    if (!nativePointInsideClip(button.clip, point.x, point.y)) return undefined;
    return Math.floor(((x - tab.x) / tab.width) * tab.count);
}
