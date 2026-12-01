import type { SceneNode } from '../scene';
import type { AccessibilitySnapshot } from '../types';
import type { EngineCore, EngineState } from './state';
export declare function accessibilityId(node: SceneNode): string;
export declare function accessibilitySnapshot(core: EngineCore, state: EngineState, changed: () => void): AccessibilitySnapshot;
