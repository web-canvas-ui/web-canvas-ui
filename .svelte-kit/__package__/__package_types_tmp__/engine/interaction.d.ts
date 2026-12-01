import type { SceneNode } from '../scene';
import type { CanvasPointerEvent, CanvasWheelEvent } from '../types';
import type { EngineCore, EngineState } from './state';
/**
 * Turns raw pointer/wheel events into state mutations on the scene graph: routes a
 * press to the correct component, drives sliders, buttons, tabs, collapses, dropdowns,
 * dialogs and grid scrolling, and emits the public event stream.
 */
export declare function pointerDown(core: EngineCore, state: EngineState, event: CanvasPointerEvent): void;
export declare function pointerMove(core: EngineCore, state: EngineState, event: CanvasPointerEvent): void;
export declare function pointerUp(core: EngineCore, state: EngineState, event: CanvasPointerEvent, cancelled?: boolean): void;
export declare function pointerLeave(state: EngineState, pointerType: string): void;
export declare function wheel(core: EngineCore, state: EngineState, event: CanvasWheelEvent): void;
export declare function setGridScroll(core: EngineCore, state: EngineState, grid: SceneNode, nextScrollTop: number): boolean;
