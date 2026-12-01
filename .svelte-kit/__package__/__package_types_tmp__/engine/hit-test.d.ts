import type { SceneNode } from '../scene';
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
export declare function inPopup(node: SceneNode): boolean;
export declare function popupLayer(node: SceneNode): number;
export declare function canvasPoint(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number): {
    x: number;
    y: number;
} | null;
export declare function localPoint(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number, target: SceneNode): {
    x: number;
    y: number;
} | null;
export declare function isWithinClip(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number, node: SceneNode): boolean;
export declare function findHit(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number): HitResult | null;
export declare function findCarouselControlHit(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number): {
    node: SceneNode;
    index: number;
} | null;
export declare function findGridScrollbarHit(core: EngineCore, canvas: HTMLCanvasElement, clientX: number, clientY: number): {
    node: SceneNode;
    pointerY: number;
    scrollTop: number;
} | null;
