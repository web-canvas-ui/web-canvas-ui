export type VideoLoadListener = (error: Error | null) => void;
export type VideoTimeListener = (currentTime: number, duration: number) => void;
/** The pooled element for `src`; loading happens as a side effect. */
export declare function acquireCanvasVideoElement(src: string): HTMLVideoElement;
/** The pooled element only once its first frame is decodable; null triggers a redraw on ready. */
export declare function getCanvasVideo(src: string): HTMLVideoElement | null;
/** The pooled element if one exists, without acquiring a reference or starting a load. */
export declare function peekCanvasVideo(src: string): HTMLVideoElement | null;
export declare function subscribeCanvasVideo(src: string, onLoad: VideoLoadListener, onTime: VideoTimeListener): () => void;
/** Drops one node reference; unloads the shared element once no node holds it. */
export declare function releaseCanvasVideo(src: string): void;
/** A dedicated `<video>` element owned by one scene node. */
export interface ManagedVideo {
    src: string;
    video: HTMLVideoElement;
    frame: HTMLCanvasElement | undefined;
    captureFrame: () => void;
    fullscreenCleanup?: () => void;
    /** Detaches the listeners, pauses and unloads the element. */
    dispose: () => void;
}
/**
 * Creates an element bound to a single consumer instead of the shared pool: playback state
 * (paused/currentTime/muted/loop) belongs to this element alone, so same-src nodes can be
 * controlled independently. `onLoad` reports readiness or a definitive load failure, `onTime`
 * forwards `timeupdate`.
 */
export declare function createCanvasVideo(src: string, onLoad: VideoLoadListener, onTime: VideoTimeListener, onSeeked?: () => void): ManagedVideo;
