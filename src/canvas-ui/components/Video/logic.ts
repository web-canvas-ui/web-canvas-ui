/**
 * Pure geometry and playback helpers for the `<Video>` controls bar. Drawing, hit testing and
 * pointer handling all resolve the same rectangles from here, so what the user sees is exactly
 * what the user clicks.
 */

import { canvasFont, number } from '../draw-utils';
import type { CanvasVideoState } from '../../types';

/** Font of the controls bar's time text; every pass that measures it must share this string so
 *  the text width (and therefore the seek track extent) is identical in draw and hit-test. */
export const VIDEO_CONTROLS_FONT = canvasFont(11);

const BAR_HEIGHT_MIN = 24;
const BAR_HEIGHT_MAX = 32;
/** Hit rectangle side of the play/pause toggle; taller bars center it, shorter bars clip it. */
const PLAY_HIT = 24;

export interface VideoControlsLayout {
    /** Bottom-aligned bar the controls sit on, in node-local coordinates. */
    bar: { y: number; height: number };
    /** Hit rectangle of the play/pause toggle. */
    play: { x: number; y: number; width: number; height: number };
    /** Fullscreen toggle at the right edge of the bar. */
    fullscreen: { x: number; y: number; width: number; height: number };
    /** Visual rectangle of the seek track; its x extent doubles as the seek hit range. */
    track: { x: number; y: number; width: number; height: number };
}

/** Formats seconds as `M:SS`, growing to `H:MM:SS` once an hour is reached. */
export function formatVideoTime(seconds: number): string {
    const total = Math.max(0, Math.floor(number(seconds, 0)));
    const secondsOfMinute = total % 60;
    const minutes = Math.floor(total / 60) % 60;
    const hours = Math.floor(total / 3600);
    const two = (value: number): string => String(value).padStart(2, '0');
    return hours > 0
        ? `${hours}:${two(minutes)}:${two(secondsOfMinute)}`
        : `${minutes}:${two(secondsOfMinute)}`;
}

/**
 * Layout of the controls bar for a `width` x `height` video, given the measured width of its
 * time text. The bar height follows the video height between 24 and 32 pixels, and the track
 * fills whatever the play toggle and the time text leave free.
 */
export function videoControlsLayout(
    width: number,
    height: number,
    textWidth: number,
): VideoControlsLayout {
    const barHeight = Math.min(
        Math.max(BAR_HEIGHT_MIN, Math.round(height / 6)),
        BAR_HEIGHT_MAX,
        Math.max(0, height),
    );
    const barY = height - barHeight;
    const play = {
        x: 4,
        y: barY + Math.max(0, (barHeight - PLAY_HIT) / 2),
        width: PLAY_HIT,
        height: Math.min(PLAY_HIT, barHeight),
    };
    const trackX = play.x + PLAY_HIT + 6;
    const fullscreen = {
        x: Math.max(0, width - 28),
        y: play.y,
        width: width >= 56 ? PLAY_HIT : 0,
        height: play.height,
    };
    const trackWidth = Math.max(0, width - 40 - textWidth - trackX);
    return {
        bar: { y: barY, height: barHeight },
        play,
        fullscreen,
        track: { x: trackX, y: barY + barHeight / 2 - 2, width: trackWidth, height: 4 },
    };
}

/** Which interactive controls region (if any) a node-local point lands on. */
export function videoControlsRegion(
    layout: VideoControlsLayout,
    x: number,
    y: number,
): 'play' | 'track' | 'fullscreen' | null {
    if (y < layout.bar.y || y > layout.bar.y + layout.bar.height) return null;
    if (x >= layout.play.x && x <= layout.play.x + layout.play.width) return 'play';
    if (
        layout.fullscreen.width > 0 &&
        x >= layout.fullscreen.x &&
        x <= layout.fullscreen.x + layout.fullscreen.width
    )
        return 'fullscreen';
    // The hit range grows 4px beyond the visual track so the thumb stays grabbable.
    if (
        layout.track.width > 0 &&
        x >= layout.track.x - 4 &&
        x <= layout.track.x + layout.track.width + 4
    ) {
        return 'track';
    }
    return null;
}

/** Seek ratio (0..1) a node-local x maps to on the track. */
export function videoSeekRatio(layout: VideoControlsLayout, x: number): number {
    if (layout.track.width <= 0) return 0;
    return Math.max(0, Math.min(1, (x - layout.track.x) / layout.track.width));
}

/**
 * Toggles playback of a dedicated element and reports the resulting state, mirroring how the
 * declarative `paused` prop reads. `play()` rejects under autoplay policies; the rejection just
 * leaves the element paused and is swallowed like in {@link applyVideoControl}.
 */
export function toggleVideoPlayback(
    video: CanvasVideoState,
    onPausedChange?: (paused: boolean) => void,
): void {
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
    onPausedChange?.(video.paused);
}

/** Seeks an element to `ratio` of its duration and reports the resulting time. */
export function seekVideoTime(
    video: CanvasVideoState,
    ratio: number,
    onSeek?: (currentTime: number) => void,
    beforeSeek?: () => void,
): void {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const time = Math.max(0, Math.min(video.duration, ratio * video.duration));
    // Only seek on an actual change, the same guard the declarative path applies.
    if (Math.abs(video.currentTime - time) > 1e-4) {
        beforeSeek?.();
        video.currentTime = time;
    }
    onSeek?.(time);
}
