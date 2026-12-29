import type { CanvasPaint } from '../../types';
import { number, paint, roundRectPath, themeColor } from '../draw-utils';

export interface ScrollbarProps {
    showScrollbar?: boolean;
    scrollTop?: number;
    scrollDuration?: number;
    scrollbarWidth?: number;
    scrollbarThumbMinHeight?: number;
    scrollbarTrackColor?: CanvasPaint;
    scrollbarThumbColor?: CanvasPaint;
    scrollbarRadius?: number;
    scrollbarThumbInset?: number;
}

export function validateScrollTop(
    value: unknown,
    component: string,
): asserts value is number | undefined {
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0))
        throw new RangeError(`${component} scrollTop must be a non-negative finite number.`);
}

export function validateScrollDuration(
    value: unknown,
    component: string,
): asserts value is number | undefined {
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0))
        throw new RangeError(`${component} scrollDuration must be a non-negative finite number.`);
}

export interface ScrollbarGeometry {
    width: number;
    height: number;
    contentHeight: number;
    maxScroll: number;
    trackWidth: number;
    trackX: number;
    thumbHeight: number;
    thumbY: number;
    trackRange: number;
}

export function scrollbarGeometry(
    width: number,
    height: number,
    contentHeight: number,
    scrollTop: number,
    props: ScrollbarProps = {},
): ScrollbarGeometry {
    const maxScroll = Math.max(0, contentHeight - height);
    const trackWidth =
        props.showScrollbar === false
            ? 0
            : Math.max(0, Math.min(width, number(props.scrollbarWidth, 6)));
    const thumbHeight =
        maxScroll > 0
            ? Math.min(
                  height,
                  Math.max(
                      1,
                      number(props.scrollbarThumbMinHeight, 18),
                      (height * height) / contentHeight,
                  ),
              )
            : height;
    const trackRange = Math.max(0, height - thumbHeight);
    const visibleMaxScroll = trackWidth > 0 ? maxScroll : 0;
    return {
        width,
        height,
        contentHeight,
        maxScroll: visibleMaxScroll,
        trackWidth,
        trackX: Math.max(0, width - trackWidth),
        thumbHeight,
        thumbY: visibleMaxScroll > 0 ? (trackRange * number(scrollTop, 0)) / visibleMaxScroll : 0,
        trackRange,
    };
}

export function scrollbarThumbVisual(
    geometry: ScrollbarGeometry,
    props: ScrollbarProps,
    progress = 0,
): { x: number; y: number; width: number; height: number; radius: number } {
    const radius = Math.max(0, Math.min(number(props.scrollbarRadius, 3), geometry.trackWidth / 2));
    const inset = Math.max(
        0,
        Math.min(number(props.scrollbarThumbInset, 1), geometry.trackWidth / 2),
    );
    const baseWidth = Math.max(0, geometry.trackWidth - inset * 2);
    const expansion = Math.max(0, Math.min(1, number(progress, 0)));
    const expandedWidth = Math.min(geometry.width, Math.max(baseWidth * 2.5, 40));
    const expandedHeight = Math.min(geometry.height, Math.max(geometry.thumbHeight * 1.75, 56));
    const width = baseWidth + (expandedWidth - baseWidth) * expansion;
    const height = geometry.thumbHeight + (expandedHeight - geometry.thumbHeight) * expansion;
    const baseRadius = Math.max(0, radius - inset);
    return {
        x: geometry.trackX + inset + (baseWidth - width) / 2,
        y: geometry.thumbY + (geometry.thumbHeight - height) / 2,
        width,
        height,
        radius: Math.min(
            width / 2,
            height / 2,
            baseRadius + (Math.min(expandedWidth, expandedHeight) / 2 - baseRadius) * expansion,
        ),
    };
}

export function drawVerticalScrollbar(
    context: CanvasRenderingContext2D,
    props: ScrollbarProps,
    geometry: ScrollbarGeometry,
    trackFallback: string,
    thumbFallback: string,
    trackTheme = '--canvas-ui-scrollbar-track',
    thumbTheme = '--canvas-ui-scrollbar-thumb',
    dragProgress = 0,
): void {
    if (geometry.height <= 0 || geometry.maxScroll <= 0 || geometry.trackWidth <= 0) return;
    const radius = Math.max(0, Math.min(number(props.scrollbarRadius, 3), geometry.trackWidth / 2));
    const thumb = scrollbarThumbVisual(geometry, props, dragProgress);

    context.fillStyle = paint(
        context,
        props.scrollbarTrackColor,
        geometry.trackX,
        0,
        geometry.trackWidth,
        geometry.height,
        themeColor(context, trackTheme, trackFallback),
    );
    if (typeof context.roundRect === 'function' || typeof context.arcTo === 'function') {
        context.beginPath();
        roundRectPath(context, geometry.trackX, 0, geometry.trackWidth, geometry.height, radius);
        context.fill();
    } else {
        context.fillRect(geometry.trackX, 0, geometry.trackWidth, geometry.height);
    }

    context.fillStyle = paint(
        context,
        props.scrollbarThumbColor,
        thumb.x,
        thumb.y,
        thumb.width,
        thumb.height,
        themeColor(context, thumbTheme, thumbFallback),
    );
    if (typeof context.roundRect === 'function' || typeof context.arcTo === 'function') {
        context.beginPath();
        roundRectPath(context, thumb.x, thumb.y, thumb.width, thumb.height, thumb.radius);
        context.fill();
    } else {
        context.fillRect(thumb.x, thumb.y, thumb.width, thumb.height);
    }
}
