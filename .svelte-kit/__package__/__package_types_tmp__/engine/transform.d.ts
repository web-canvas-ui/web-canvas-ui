import type { SceneNode } from '../scene';
import type { Transform } from '../types';
/**
 * Pure 2D affine-transform math shared by hit-testing, layout and input routing.
 * A transform is the `[a, b, c, d, e, f]` matrix tuple used by the Canvas API.
 */
export declare function multiplyTransform(parent: Transform, props: Record<string, unknown>): Transform;
export declare function invertPoint(x: number, y: number, transform: Transform): {
    x: number;
    y: number;
} | null;
/** Accumulated world transform of a node from the scene root down to it. */
export declare function nodeTransform(node: SceneNode): Transform;
