import type { SceneNode } from '../scene';
import type { EngineCore } from './state';
export declare function chooseUploadFiles(node: SceneNode, core: EngineCore): void;
export declare function removeUploadFile(node: SceneNode, core: EngineCore, index: number): void;
export declare function uploadRowAt(node: SceneNode, x: number, y: number): number | undefined;
