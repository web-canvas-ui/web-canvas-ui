import type { SceneNode } from '../scene';
import type { EngineCore, EngineState, TextControlDescription } from './state';
/**
 * Keeps the off-canvas DOM input overlay (text inputs / textareas / date pickers)
 * in sync with the scene graph: mount/update/teardown bridges and push value,
 * focus and scroll state back into the corresponding {@link SceneNode}s.
 */
export declare function syncTextControls(core: EngineCore, state: EngineState, descriptions: TextControlDescription[], changed: () => void): void;
export declare function updateTextControlVisibility(core: EngineCore, state: EngineState): void;
export declare function removeTextControls(state: EngineState, node: SceneNode): void;
