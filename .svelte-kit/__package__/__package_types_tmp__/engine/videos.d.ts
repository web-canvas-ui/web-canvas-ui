import type { ManagedVideo } from '../video-assets';
import type { SceneNode } from '../scene';
import type { EngineCore, EngineState } from './state';
export declare function enterVideoFullscreen(managed: ManagedVideo, node: SceneNode): void;
/**
 * Rebuilds the cached list of `video` scene nodes and gives every node a dedicated
 * `<video>` element, tearing down (and unloading) elements for nodes that leave the scene or
 * switch `src`. Each element reports load errors and `timeupdate` directly to its own node's
 * callbacks, and is injected as the `_videoElement` draw prop so the draw path paints the node's
 * element — same-src nodes therefore never share playback state.
 *
 * <p>Called from `reconcile()` after the scene children synced, so the cache stays accurate:
 * nodes only enter or leave the scene during a reconcile, which always runs this pass.</p>
 */
export declare function syncVideos(core: EngineCore, state: EngineState): void;
/**
 * Keeps the scene dirty exactly while a video advances: a drawn frame is worth one repaint,
 * so a new frame (or a video that just started playing) dirties the scene once. Paused, ended
 * and hidden videos cost nothing, and the loop survives seeks and playback-rate changes
 * because it watches `currentTime` rather than a paused flag.
 *
 * <p>Walks the node list cached by {@link syncVideos} instead of traversing the scene, so this
 * per-frame pass costs O(video nodes) rather than O(scene nodes); recycling of trackers for
 * removed nodes also happens once per reconcile instead of once per frame. Each node's
 * declarative playback control is applied to its own dedicated element here — the draw path
 * (including image export via `renderTo`) never mutates playback state.</p>
 */
export declare function advanceVideos(core: EngineCore, state: EngineState): void;
