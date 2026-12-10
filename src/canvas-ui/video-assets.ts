import type { CanvasVideoResource, CanvasVideoState } from './types';

export type VideoLoadListener = (error: Error | null) => void;
export type VideoTimeListener = (currentTime: number, duration: number) => void;

interface VideoAsset {
    video: HTMLVideoElement;
    error: Error | null;
    /** Reference count from `video` scene nodes; the element is unloaded at zero. */
    refs: number;
    loadListeners: Set<VideoLoadListener>;
    timeListeners: Set<VideoTimeListener>;
}

// Fallback pool of one <video> element per src, used by draws that run outside the engine
// (which gives every scene node its own dedicated element through `createCanvasVideo`). `refs`
// keeps a still-referenced element alive across tree updates that briefly drop and re-add a node.
const assets = new Map<string, VideoAsset>();

/** Event wiring shared by the pooled elements and the dedicated per-node elements. */
interface VideoHandlers {
    onReady: () => void;
    onFail: (error: Error) => void;
    onTime: (currentTime: number, duration: number) => void;
    /** Notified on `seeked`: the element finished seeking and the new frame is paintable. */
    onSeeked?: () => void;
}

/**
 * Configures one `<video>` element for loading: autoplay-safe preload, inline mobile playback,
 * anonymous CORS first with a single non-CORS retry, and dispatch of load/time events to the
 * handlers. Returns a detach function removing the listeners.
 */
function configureVideoElement(
    video: HTMLVideoElement,
    handlers: VideoHandlers,
    allowNonCorsRetry = true,
    onNonCorsRetry?: () => void,
): () => void {
    // Autoplay is never implied by loading: playback starts only when a drawing node declares
    // `autoplay` or `paused: false`, so simply mounting a <Video> cannot trigger policy errors.
    video.preload = 'auto';
    video.playsInline = true; // required for inline playback on mobile
    video.muted = true;
    if (typeof video.setAttribute === 'function') {
        const controls = new Set(
            typeof video.getAttribute === 'function'
                ? video.getAttribute('controlslist')?.split(/\s+/).filter(Boolean)
                : undefined,
        );
        controls.add('noplaybackrate');
        video.setAttribute('controlslist', [...controls].join(' '));
    }
    video.crossOrigin = 'anonymous'; // keep the destination canvas untainted
    let canRetryWithoutCors = allowNonCorsRetry;
    const onLoadedData = () => {
        canRetryWithoutCors = false;
        handlers.onReady();
    };
    const onError = () => {
        if (canRetryWithoutCors) {
            canRetryWithoutCors = false;
            onNonCorsRetry?.();
            video.removeAttribute('crossorigin');
            video.load();
            return;
        }
        handlers.onFail(new Error(`Canvas video failed to load: ${video.src}`));
    };
    const onTimeUpdate = () => {
        handlers.onTime(video.currentTime, video.duration);
    };
    const onSeeked = () => handlers.onSeeked?.();
    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('error', onError);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('canplay', onSeeked);
    return () => {
        video.removeEventListener('loadeddata', onLoadedData);
        video.removeEventListener('error', onError);
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('canplay', onSeeked);
    };
}

function loadAsset(src: string): VideoAsset {
    const existing = assets.get(src);
    if (existing) {
        existing.refs += 1;
        return existing;
    }
    const video = document.createElement('video');
    const asset: VideoAsset = {
        video,
        error: null,
        refs: 1,
        loadListeners: new Set(),
        timeListeners: new Set(),
    };
    configureVideoElement(video, {
        onReady: () => {
            asset.error = null;
            asset.loadListeners.forEach((listener) => listener(null));
        },
        onFail: (error) => {
            asset.error = error;
            asset.loadListeners.forEach((listener) => listener(error));
        },
        onTime: (currentTime, duration) => {
            asset.timeListeners.forEach((listener) => listener(currentTime, duration));
        },
    });
    assets.set(src, asset);
    video.src = src;
    return asset;
}

/** The pooled element for `src`; loading happens as a side effect. */
export function acquireCanvasVideoElement(src: string): HTMLVideoElement {
    return loadAsset(src).video;
}

/** The pooled element only once its first frame is decodable; null triggers a redraw on ready. */
export function getCanvasVideo(src: string): HTMLVideoElement | null {
    const asset = assets.get(src);
    if (!asset) return loadAsset(src).video;
    return asset.video.readyState >= 2 && !asset.error ? asset.video : null;
}

/** The pooled element if one exists, without acquiring a reference or starting a load. */
export function peekCanvasVideo(src: string): HTMLVideoElement | null {
    return assets.get(src)?.video ?? null;
}

export function subscribeCanvasVideo(
    src: string,
    onLoad: VideoLoadListener,
    onTime: VideoTimeListener,
): () => void {
    const asset = loadAsset(src);
    asset.loadListeners.add(onLoad);
    asset.timeListeners.add(onTime);
    if (asset.video.readyState >= 2) onLoad(asset.error);
    return () => {
        asset.loadListeners.delete(onLoad);
        asset.timeListeners.delete(onTime);
    };
}

/** Drops one node reference; unloads the shared element once no node holds it. */
export function releaseCanvasVideo(src: string): void {
    const asset = assets.get(src);
    if (!asset) return;
    asset.refs -= 1;
    if (asset.refs > 0) return;
    assets.delete(src);
    asset.video.pause();
    asset.video.removeAttribute('src');
    asset.video.load(); // releases the decoder and the network stream
}

/** A dedicated `<video>` element owned by one scene node. */
export interface ManagedVideo extends CanvasVideoResource {
    nativeElement?: HTMLVideoElement;
}

/**
 * Creates an element bound to a single consumer instead of the shared pool: playback state
 * (paused/currentTime/muted/loop) belongs to this element alone, so same-src nodes can be
 * controlled independently. `onLoad` reports readiness or a definitive load failure, `onTime`
 * forwards `timeupdate`.
 */
export function createCanvasVideo(
    src: string,
    onLoad: VideoLoadListener,
    onTime: VideoTimeListener,
    onSeeked?: () => void,
    allowNonCorsRetry = true,
    onNonCorsRetry?: () => void,
    onPictureInPictureChange?: (active: boolean) => void,
): ManagedVideo {
    const video = document.createElement('video');
    const detach = configureVideoElement(
        video,
        {
            onReady: () => onLoad(null),
            onFail: (error) => onLoad(error),
            onTime: (currentTime, duration) => onTime(currentTime, duration),
            onSeeked,
        },
        allowNonCorsRetry,
        onNonCorsRetry,
    );
    const onEnterPictureInPicture = () => {
        try {
            managed.captureFrame();
        } catch (error) {
            console.error(
                '[canvas-ui] Failed to retain the video frame for Picture-in-Picture:',
                error,
            );
        }
        managed.pictureInPicture = true;
        managed.pictureInPicturePaused = video.paused;
        (video as CanvasVideoState).pictureInPicture = true;
        onPictureInPictureChange?.(true);
    };
    const onLeavePictureInPicture = () => {
        managed.pictureInPicture = false;
        managed.pictureInPicturePaused = undefined;
        (video as CanvasVideoState).pictureInPicture = false;
        onPictureInPictureChange?.(false);
    };
    video.addEventListener('enterpictureinpicture', onEnterPictureInPicture);
    video.addEventListener('leavepictureinpicture', onLeavePictureInPicture);
    video.src = src;
    const managed: ManagedVideo = {
        src,
        video,
        nativeElement: video,
        frame: undefined,
        captureFrame: () => {
            if (
                managed.pictureInPicture ||
                video.readyState < 2 ||
                video.seeking ||
                !video.videoWidth ||
                !video.videoHeight
            )
                return;
            const canvas = isCanvasElement(managed.frame)
                ? managed.frame
                : document.createElement('canvas');
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Canvas 2D context is not available for video seeking.');
            if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
            if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0);
            managed.frame = canvas;
        },
        dispose: () => {
            managed.fullscreenCleanup?.();
            detach();
            video.removeEventListener('enterpictureinpicture', onEnterPictureInPicture);
            video.removeEventListener('leavepictureinpicture', onLeavePictureInPicture);
            video.pause();
            video.removeAttribute('src');
            video.load(); // releases the decoder and the network stream
            managed.frame = undefined;
        },
    };
    return managed;
}

function isCanvasElement(value: unknown): value is HTMLCanvasElement {
    return (
        typeof value === 'object' &&
        value !== null &&
        'width' in value &&
        typeof value.width === 'number' &&
        'height' in value &&
        typeof value.height === 'number' &&
        'getContext' in value &&
        typeof value.getContext === 'function'
    );
}
