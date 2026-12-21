import type { UniVideoEntry } from './runtime';

export interface UniNativeVideo {
    entry: UniVideoEntry;
    layout: { width: number; height: number };
    onPausedChange?: (paused: boolean) => void;
}

export function createUniVideoEvents(requestRender: () => void) {
    return {
        playback(item: UniNativeVideo, paused: boolean) {
            item.entry.state.update(paused ? { paused } : { paused, ended: false, readyState: 4 });
            if (!paused) item.entry.onLoad(null);
            item.onPausedChange?.(paused);
            requestRender();
        },
        ended(item: UniNativeVideo) {
            item.entry.state.update({ paused: true, ended: true });
            item.onPausedChange?.(true);
            requestRender();
        },
        time(
            item: UniNativeVideo,
            event: { detail?: { currentTime?: number; duration?: number } },
        ) {
            const currentTime = event.detail?.currentTime;
            const duration = event.detail?.duration;
            if (typeof currentTime !== 'number' || typeof duration !== 'number') {
                console.error('[canvas-ui/uniapp] Invalid video time update.', event);
                return;
            }
            item.entry.state.update({
                currentTime,
                duration,
                readyState: duration > 0 ? 4 : 2,
                videoWidth: item.layout.width,
                videoHeight: item.layout.height,
            });
            item.entry.onTime(currentTime, duration);
            requestRender();
        },
        metadata(
            item: UniNativeVideo,
            event: { detail?: { width?: number; height?: number; duration?: number } },
        ) {
            item.entry.state.update({
                readyState: 2,
                videoWidth: event.detail?.width ?? item.layout.width,
                videoHeight: event.detail?.height ?? item.layout.height,
                duration: event.detail?.duration ?? 0,
            });
            item.entry.onLoad(null);
            requestRender();
        },
        progress(item: UniNativeVideo) {
            item.entry.state.update({
                readyState: 2,
                videoWidth: item.layout.width,
                videoHeight: item.layout.height,
            });
            requestRender();
        },
        error(item: UniNativeVideo, event: { detail?: { errMsg?: string } }) {
            item.entry.onLoad(
                new Error(event.detail?.errMsg ?? 'UniApp video playback failed.'),
                true,
            );
        },
    };
}
