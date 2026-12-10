import { createCanvasVideo } from '../video-assets';
import type { ManagedVideo } from '../video-assets';
import type { SceneNode } from '../scene';
import { applyVideoControl } from '../components/Video';
import type { VideoProps } from '../components/Video';
import type { EngineCore, EngineState } from './state';

type NativeFullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
const remoteVideoIds = new WeakMap<SceneNode, string>();
const videoMutedProps = new WeakMap<ManagedVideo, boolean | undefined>();
let nextRemoteVideoId = 1;

function syncVideoMuted(managed: ManagedVideo, node: SceneNode): void {
    const muted = typeof node.props.muted === 'boolean' ? node.props.muted : undefined;
    if (!videoMutedProps.has(managed) || videoMutedProps.get(managed) !== muted) {
        managed.video.muted = muted ?? true;
        videoMutedProps.set(managed, muted);
    }
}

function setVideoLoadError(node: SceneNode, src: string, failed: boolean): void {
    if (node.props.src === src && (node.props._videoLoadError === true) !== failed) {
        node.setProps({ _videoLoadError: failed });
    }
}

export function enterVideoFullscreen(managed: ManagedVideo, node: SceneNode): void {
    if (managed.fullscreenCleanup) return;
    if (managed.enterFullscreen) {
        managed.enterFullscreen();
        return;
    }
    const nativeElement = managed.nativeElement ?? (managed.video as HTMLVideoElement);
    if (!nativeElement) throw new Error('Canvas video fullscreen requires a native video element.');
    const video: NativeFullscreenVideo = nativeElement;
    const document = video.ownerDocument;
    const reportError = (reason: unknown) => {
        const error =
            reason instanceof Error
                ? reason
                : new Error(`Video fullscreen failed: ${String(reason)}`);
        const onError = node.props.onError;
        if (typeof onError === 'function') (onError as (error: Error) => void)(error);
        else console.error('[canvas-ui] Failed to enter video fullscreen:', error);
    };
    if (!document.body) {
        reportError(new Error('Video fullscreen requires a document body.'));
        return;
    }

    const previousStyle = video.getAttribute('style');
    const previousControls = video.controls;
    let entered = false;
    const onFullscreenChange = () => {
        if (document.fullscreenElement === video) entered = true;
        else if (entered) cleanup();
    };
    const onWebkitBegin = () => {
        entered = true;
    };
    const onPlaybackChange = () => {
        node.setProps({ paused: video.paused });
        (node.props.onPausedChange as ((paused: boolean) => void) | undefined)?.(video.paused);
    };
    const onSeeking = () => node.setProps({ currentTime: undefined });
    const onSeeked = () => {
        node.markDirty();
        (node.props.onSeek as ((currentTime: number) => void) | undefined)?.(video.currentTime);
    };
    const cleanup = () => {
        if (entered) node.setProps({ paused: video.paused });
        document.removeEventListener('fullscreenchange', onFullscreenChange);
        video.removeEventListener('webkitbeginfullscreen', onWebkitBegin);
        video.removeEventListener('webkitendfullscreen', cleanup);
        video.removeEventListener('play', onPlaybackChange);
        video.removeEventListener('pause', onPlaybackChange);
        video.removeEventListener('seeking', onSeeking);
        video.removeEventListener('seeked', onSeeked);
        video.controls = previousControls;
        if (previousStyle === null) video.removeAttribute('style');
        else video.setAttribute('style', previousStyle);
        video.remove();
        managed.fullscreenCleanup = undefined;
        node.markDirty();
    };

    managed.fullscreenCleanup = cleanup;
    document.addEventListener('fullscreenchange', onFullscreenChange);
    video.addEventListener('webkitbeginfullscreen', onWebkitBegin);
    video.addEventListener('webkitendfullscreen', cleanup);
    video.addEventListener('play', onPlaybackChange);
    video.addEventListener('pause', onPlaybackChange);
    video.addEventListener('seeking', onSeeking);
    video.addEventListener('seeked', onSeeked);
    try {
        video.controls = true;
        video.style.cssText =
            'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:2147483647';
        document.body.appendChild(video);
        if (typeof video.requestFullscreen === 'function') {
            void video.requestFullscreen().catch((error: unknown) => {
                if (managed.fullscreenCleanup !== cleanup) return;
                cleanup();
                reportError(error);
            });
        } else if (typeof video.webkitEnterFullscreen === 'function') {
            video.webkitEnterFullscreen();
        } else {
            cleanup();
            reportError(new Error('Native video fullscreen is not supported by this browser.'));
        }
    } catch (error) {
        cleanup();
        reportError(error);
    }
}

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
export function syncVideos(core: EngineCore, state: EngineState): void {
    // The array is reused in place (never reassigned), so `replaceProps` never invalidates it.
    const nodes = state.videoNodes;
    nodes.length = 0;
    core.scene.traverse((node) => {
        if (node.type !== 'video') return;
        const src = node.props.src;
        if (typeof src !== 'string' || !src) return;
        nodes.push(node);
    });
    if (
        state.hoveredVideo &&
        (!nodes.includes(state.hoveredVideo) ||
            state.hoveredVideo.props.controls !== true ||
            state.hoveredVideo.props.controlsOnHover !== true ||
            state.hoveredVideo.props.visible === false ||
            state.hoveredVideo.props.disabled === true)
    ) {
        state.hoveredVideo = null;
    }
    // Release dedicated elements of nodes that left the scene or switched src.
    for (const [node, managed] of state.videoElements) {
        const src = node.props.src;
        if (!nodes.includes(node) || managed.src !== src) {
            managed.dispose();
            state.videoElements.delete(node);
        }
    }
    // Recycle trackers when nodes leave in either the main thread or a worker.
    for (const node of state.videoFrames.keys()) {
        if (!nodes.includes(node)) state.videoFrames.delete(node);
    }
    if (typeof document === 'undefined') {
        if (!nodes.length) return;
        if (!core.inputBridge.mountVideo) {
            throw new Error('Worker Canvas requires a main-thread video bridge for <Video>.');
        }
        for (const node of nodes) {
            const src = node.props.src as string;
            let managed = state.videoElements.get(node);
            if (!managed || managed.src !== src) {
                let id = remoteVideoIds.get(node);
                if (!id) {
                    id = `canvas-ui-video-${nextRemoteVideoId++}`;
                    remoteVideoIds.set(node, id);
                }
                managed = core.inputBridge.mountVideo(
                    id,
                    src,
                    (error, loadFailed) => {
                        core.scene.markDirty();
                        if (!error || loadFailed) setVideoLoadError(node, src, Boolean(error));
                        if (error) {
                            const onError = node.props.onError as
                                ((error: Error) => void) | undefined;
                            if (onError) onError(error);
                            else console.error('[canvas-ui] Video failed to load:', error);
                        }
                    },
                    (currentTime, duration) => {
                        (
                            node.props.onTimeUpdate as
                                ((currentTime: number, duration: number) => void) | undefined
                        )?.(currentTime, duration);
                    },
                    (frame) => {
                        node.props._videoFrame = frame;
                        markVideoPaintDirty(node);
                    },
                );
                state.videoElements.set(node, managed);
            }
            syncVideoMuted(managed, node);
            node.props._videoElement = managed.video;
            node.props._videoFrame = managed.frame;
            node.props._workerVideoId = remoteVideoIds.get(node);
            node.props._videoControlsVisible = state.hoveredVideo === node;
        }
        return;
    }
    for (const node of nodes) {
        const src = node.props.src as string;
        let managed = state.videoElements.get(node);
        if (!managed || managed.src !== src) {
            managed = createCanvasVideo(
                src,
                (error) => {
                    core.scene.markDirty();
                    setVideoLoadError(node, src, Boolean(error));
                    if (error) {
                        (node.props.onError as ((error: Error) => void) | undefined)?.(error);
                    }
                },
                (currentTime, duration) => {
                    (
                        node.props.onTimeUpdate as
                            ((currentTime: number, duration: number) => void) | undefined
                    )?.(currentTime, duration);
                },
                // A paused element's post-seek frame only reaches the Canvas through a repaint:
                // `currentTime` flips the instant a seek is issued (one repaint then, while the
                // media is still traveling), so without this nudge on `seeked` the new frame
                // would never paint and a paused clip would sit blank after a seek.
                () => markVideoPaintDirty(node),
                true,
                undefined,
                () => {
                    node.props._videoFrame = state.videoElements.get(node)?.frame;
                    markVideoPaintDirty(node);
                },
            );
            state.videoElements.set(node, managed);
        }
        syncVideoMuted(managed, node);
        // `replaceProps` rebuilds the props object every reconcile, so re-inject the draw prop.
        node.props._videoElement = managed.video;
        node.props._videoFrame = managed.frame;
        node.props._videoControlsVisible = state.hoveredVideo === node;
    }
}

/**
 * Applies playback controls and schedules redraws. Worker videos repaint when a decoded
 * frame arrives; their native overlay fallback only needs Canvas repaints for visible controls.
 * Main-thread videos still repaint while playing because their frames are drawn directly.
 *
 * <p>Walks the node list cached by {@link syncVideos} instead of traversing the scene, so this
 * per-frame pass costs O(video nodes) rather than O(scene nodes); recycling of trackers for
 * removed nodes also happens once per reconcile instead of once per frame. Each node's
 * declarative playback control is applied to its own dedicated element here — the draw path
 * (including image export via `renderTo`) never mutates playback state.</p>
 */
export function advanceVideos(_core: EngineCore, state: EngineState): void {
    // No cached nodes means the last reconcile held no video node and `syncVideos` has
    // recycled every tracker; there is nothing to advance, so skip the loop entirely.
    const nodes = state.videoNodes;
    if (nodes.length === 0 && state.videoFrames.size === 0) return;
    for (const node of nodes) {
        const src = node.props.src;
        if (typeof src !== 'string' || !src || node.props.visible === false) continue;
        const managed = state.videoElements.get(node);
        if (!managed || managed.src !== src) continue;
        const video = managed.video;
        const props = node.props as unknown as VideoProps;
        // Native media events are queued: applying stale playback/seek props before they
        // arrive would undo a fullscreen control gesture.
        const controlProps =
            managed.fullscreenCleanup || managed.pictureInPicture
                ? { ...props, paused: undefined, autoplay: false, currentTime: undefined }
                : props;
        applyVideoControl(video, controlProps, () => {
            managed.captureFrame();
            node.props._videoFrame = managed.frame;
        });
        if (managed.pictureInPicture) {
            if (
                managed.pictureInPicturePaused !== undefined &&
                managed.pictureInPicturePaused !== video.paused
            ) {
                node.setProps({ paused: video.paused });
                (node.props.onPausedChange as ((paused: boolean) => void) | undefined)?.(
                    video.paused,
                );
            }
            managed.pictureInPicturePaused = video.paused;
            const frame = state.videoFrames.get(node);
            if (frame) {
                frame.time = video.currentTime;
                frame.duration = video.duration;
                frame.playing = !video.paused && !video.ended;
            }
            continue;
        }
        const frame = state.videoFrames.get(node);
        if (!frame || frame.src !== src) {
            // First draw of this node (or a src switch): the frame is on screen now.
            state.videoFrames.set(node, { src, time: -1, duration: -1, playing: false });
            markVideoPaintDirty(node);
            continue;
        }
        const playing = !video.paused && !video.ended;
        const time = video.currentTime;
        if (video.workerProxy) {
            const controlsVisible =
                props.controls === true &&
                (props.controlsOnHover !== true || node.props._videoControlsVisible === true);
            if (
                controlsVisible &&
                (time !== frame.time ||
                    video.duration !== frame.duration ||
                    playing !== frame.playing)
            )
                markVideoPaintDirty(node);
        } else if (playing || time !== frame.time || frame.playing) markVideoPaintDirty(node);
        frame.time = time;
        frame.duration = video.duration;
        frame.playing = playing;
    }
}

function markVideoPaintDirty(node: SceneNode): void {
    if (!node.selfDirty || node.paintOnlyDirty) node.markPaintDirty();
    else node.parent?.markPaintDirty(node);
}
