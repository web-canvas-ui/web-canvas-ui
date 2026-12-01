/**
 * Pure geometry and playback helpers for the `<Video>` controls bar. Drawing, hit testing and
 * pointer handling all resolve the same rectangles from here, so what the user sees is exactly
 * what the user clicks.
 */
/** Font of the controls bar's time text; every pass that measures it must share this string so
 *  the text width (and therefore the seek track extent) is identical in draw and hit-test. */
export declare const VIDEO_CONTROLS_FONT = "11px sans-serif";
export interface VideoControlsLayout {
    /** Bottom-aligned bar the controls sit on, in node-local coordinates. */
    bar: {
        y: number;
        height: number;
    };
    /** Hit rectangle of the play/pause toggle. */
    play: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /** Fullscreen toggle at the right edge of the bar. */
    fullscreen: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /** Visual rectangle of the seek track; its x extent doubles as the seek hit range. */
    track: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}
/** Formats seconds as `M:SS`, growing to `H:MM:SS` once an hour is reached. */
export declare function formatVideoTime(seconds: number): string;
/**
 * Layout of the controls bar for a `width` x `height` video, given the measured width of its
 * time text. The bar height follows the video height between 24 and 32 pixels, and the track
 * fills whatever the play toggle and the time text leave free.
 */
export declare function videoControlsLayout(width: number, height: number, textWidth: number): VideoControlsLayout;
/** Which interactive controls region (if any) a node-local point lands on. */
export declare function videoControlsRegion(layout: VideoControlsLayout, x: number, y: number): 'play' | 'track' | 'fullscreen' | null;
/** Seek ratio (0..1) a node-local x maps to on the track. */
export declare function videoSeekRatio(layout: VideoControlsLayout, x: number): number;
/**
 * Toggles playback of a dedicated element and reports the resulting state, mirroring how the
 * declarative `paused` prop reads. `play()` rejects under autoplay policies; the rejection just
 * leaves the element paused and is swallowed like in {@link applyVideoControl}.
 */
export declare function toggleVideoPlayback(video: HTMLVideoElement, onPausedChange?: (paused: boolean) => void): void;
/** Seeks an element to `ratio` of its duration and reports the resulting time. */
export declare function seekVideoTime(video: HTMLVideoElement, ratio: number, onSeek?: (currentTime: number) => void, beforeSeek?: () => void): void;
