import type { SceneNode } from '../scene';
import type { CanvasUIEventTarget, InputLayout } from '../types';
/**
 * Pure predicates and derived getters over a {@link SceneNode} subtree.
 * None of these read engine-level mutable state — they only inspect nodes.
 */
export declare function hasVisibleAncestors(node: SceneNode): boolean;
export declare function activeDialog(root: SceneNode): SceneNode | null;
export declare function eventTarget(node: SceneNode): CanvasUIEventTarget;
export declare function isCanvasElement(value: unknown): value is HTMLCanvasElement;
export declare function isInteractive(type: string): boolean;
export declare function isDescendantOf(node: SceneNode, ancestor: SceneNode): boolean;
export declare function setTreeVisibility(node: SceneNode, visible: boolean): void;
export declare function controlSize(node: SceneNode): {
    width: number;
    height: number;
};
export declare function isTextControlVisible(node: SceneNode, layout: InputLayout, modal?: SceneNode | null): boolean;
export declare function textControlLayout(node: SceneNode, layout: InputLayout, modal: SceneNode | null): InputLayout;
