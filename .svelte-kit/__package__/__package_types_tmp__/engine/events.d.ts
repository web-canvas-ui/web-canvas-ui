import type { SceneNode } from '../scene';
import type { CanvasPointerEvent } from '../types';
import type { CanvasViewPointerEvent } from '../components/CanvasView';
import type { HitResult } from './hit-test';
import type { EngineCore } from './state';
/**
 * Translates resolved pointer geometry into the public {@link CanvasUIEvent}
 * stream and the per-node `canvasView` pointer callbacks.
 */
export declare function emitPointerEvent(core: EngineCore, type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', event: CanvasPointerEvent, hit: HitResult | null, point: {
    x: number;
    y: number;
}): void;
export declare function emitCanvasViewPointerEvent(type: CanvasViewPointerEvent['type'], node: SceneNode, x: number, y: number, event: CanvasPointerEvent): void;
