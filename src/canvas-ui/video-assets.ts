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

// One pooled <video> element per src, shared by every node using it: a single decode pipeline
// and one network stream no matter how many nodes display the same footage. `refs` keeps a
// still-referenced element alive across tree updates that briefly drop and re-add a node.
const assets = new Map<string, VideoAsset>();

function loadAsset(src: string): VideoAsset {
    const existing = assets.get(src);
    if (existing) {
        existing.refs += 1;
        return existing;
    }
    const video = document.createElement('video');
    // Autoplay is never implied by loading: playback starts only when a drawing node declares
    // `autoplay` or `paused: false`, so simply mounting a <Video> cannot trigger policy errors.
    video.preload = 'auto';
    video.playsInline = true; // required for inline playback on mobile
    video.crossOrigin = 'anonymous'; // keep the destination canvas untainted
    const asset: VideoAsset = {
        video,
        error: null,
        refs: 1,
        loadListeners: new Set(),
        timeListeners: new Set(),
    };
    assets.set(src, asset);
    let canRetryWithoutCors = true;
    video.addEventListener('loadeddata', () => {
        canRetryWithoutCors = false;
        asset.error = null;
        asset.loadListeners.forEach((listener) => listener(null));
    });
    video.addEventListener('error', () => {
        if (canRetryWithoutCors) {
            canRetryWithoutCors = false;
            video.removeAttribute('crossorigin');
            video.load();
            return;
        }
        asset.error = new Error(`Canvas video failed to load: ${src}`);
        asset.loadListeners.forEach((listener) => listener(asset.error));
    });
    video.addEventListener('timeupdate', () => {
        asset.timeListeners.forEach((listener) => listener(video.currentTime, video.duration));
    });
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
