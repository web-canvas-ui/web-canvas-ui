import type { VNode } from '../types';
import type { CarouselTransition } from './state';
export interface VirtualGridLayout {
    token: unknown;
    width: number;
    contentHeight: number;
    entries: {
        child: VNode;
        index: number;
        top: number;
        bottom: number;
        maxBottom: number;
    }[];
}
export declare function createVirtualGridLayout(vnode: VNode): VirtualGridLayout;
export declare function visibleGridChildren(layout: VirtualGridLayout, scrollTop: number, height: number, overscan: number): VNode[];
/**
 * Pure helpers that rewrite a VNode tree during the `prepare` normalization pass,
 * plus metrics used by grid scrolling. They never touch engine state.
 */
export declare function layoutGridChildren(vnode: VNode): {
    children: VNode[];
    contentHeight: number;
    width: number;
};
export declare function translateChildren(children: VNode[], offsetX: number, offsetY: number): VNode[];
export declare function setVNodeVisibility(children: VNode[], parentVisible: boolean): VNode[];
export declare function carouselItemOffset(index: number, transition: CarouselTransition | undefined | null, progress: number, width: number): number;
export declare function gridScrollbarMetrics(props: Record<string, unknown>): {
    width: number;
    height: number;
    maxScroll: number;
    thumbHeight: number;
    trackX: number;
    thumbY: number;
};
