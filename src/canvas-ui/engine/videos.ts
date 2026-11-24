import { peekCanvasVideo, releaseCanvasVideo, subscribeCanvasVideo } from '../video-assets';
import type { SceneNode } from '../scene';
import type { EngineCore, EngineState } from './state';

/**
 * Subscribes the engine to the shared video pool for every `video` source in the scene,
 * tearing down (and unloading) subscriptions for sources that disappear. Load events mark
 * the scene dirty and forward to each video node's `onError`/`onTimeUpdate` callbacks.
 */

export function syncVideos(core: EngineCore, state: EngineState): void {
    const sources = new Set<string>();
    core.scene.traverse((node) => {
        if (node.type !== 'video') return;
        const src = node.props.src;
        if (typeof src !== 'string' || !src) return;
        sources.add(src);
    });
    for (const [source, dispose] of state.videoSubscriptions) {
        if (!sources.has(source)) {
            dispose();
            state.videoSubscriptions.delete(source);
            releaseCanvasVideo(source);
        }
    }
    for (const source of sources) {
        if (state.videoSubscriptions.has(source)) continue;
        const dispose = subscribeCanvasVideo(
            source,
            (error) => {
                core.scene.markDirty();
                if (error) {
                    core.scene.traverse((node) => {
                        if (node.type === 'video' && node.props.src === source) {
                            (node.props.onError as ((error: Error) => void) | undefined)?.(error);
                        }
                    });
                }
            },
            (currentTime, duration) => {
                core.scene.traverse((node) => {
                    if (node.type === 'video' && node.props.src === source) {
                        (
                            node.props.onTimeUpdate as
                                ((currentTime: number, duration: number) => void) | undefined
                        )?.(currentTime, duration);
                    }
                });
            },
        );
        state.videoSubscriptions.set(source, dispose);
    }
}

/**
 * Keeps the scene dirty exactly while a video advances: a drawn frame is worth one repaint,
 * so a new frame (or a video that just started playing) dirties the scene once. Paused,
 * ended and hidden videos cost nothing, and the loop survives seeks and playback-rate
 * changes because it watches `currentTime` rather than a paused flag.
 */
export function advanceVideos(core: EngineCore, state: EngineState): void {
    // No subscriptions and no trackers means the scene held no video node on every recent
    // pass, so there is nothing to advance and nothing to recycle; skip the traverse.
    if (state.videoSubscriptions.size === 0 && state.videoFrames.size === 0) return;
    let repaint = false;
    const visited = new Set<SceneNode>();
    core.scene.traverse((node) => {
        if (node.type !== 'video') return;
        visited.add(node);
        const src = node.props.src;
        if (typeof src !== 'string' || !src || node.props.visible === false) return;
        const frame = state.videoFrames.get(node);
        if (!frame || frame.src !== src) {
            // First draw of this node (or a src switch): the frame is on screen now.
            state.videoFrames.set(node, { src, time: -1, playing: false });
            repaint = true;
            return;
        }
        const video = peekCanvasVideo(src);
        const playing = Boolean(video && !video.paused && !video.ended);
        const time = video ? video.currentTime : 0;
        if (playing || time !== frame.time || frame.playing) repaint = true;
        frame.time = time;
        frame.playing = playing;
    });
    // Recycle trackers of video nodes that left the scene since the last pass.
    for (const node of state.videoFrames.keys()) {
        if (!visited.has(node)) state.videoFrames.delete(node);
    }
    if (repaint) core.scene.markDirty();
}
