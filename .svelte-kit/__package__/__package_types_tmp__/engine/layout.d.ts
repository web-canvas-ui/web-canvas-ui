import type { SceneNode } from '../scene';
import { type Transform, type VNode } from '../types';
import type { EngineCore, EngineState, TextControlDescription } from './state';
export declare function activeCollapseKeys(state: EngineState, stateKey: string, props: Record<string, unknown>): Set<string>;
export declare function layoutCollapseNodes(parent: SceneNode, active: Set<string>): void;
export declare function prepare(core: EngineCore, state: EngineState, vnodes: VNode[], parentTransform: Transform, parentVisible: boolean, parentPath: string, descriptions: TextControlDescription[]): VNode[];
