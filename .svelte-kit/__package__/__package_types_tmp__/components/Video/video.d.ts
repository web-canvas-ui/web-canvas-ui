import type { TransformProps } from '../../types';
import { type MediaObjectFit } from '../draw-utils';
export interface VideoProps extends TransformProps {
    src: string;
    width?: number;
    height?: number;
    objectFit?: MediaObjectFit;
    /** Start playback as soon as the frame draws; browsers still require `muted` for autoplay. */
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    /** Declarative play/pause: `false` plays, `true` pauses; native fullscreen controls take precedence. */
    paused?: boolean;
    /** Seek target in seconds; set once, not every frame. Native fullscreen controls take precedence. */
    currentTime?: number;
    /** Shows playback, seek and fullscreen controls. */
    controls?: boolean;
    /** Show controls on hover, or after a tap on touch devices. */
    controlsOnHover?: boolean;
    /** Background of the controls bar. Default: a translucent dark scrim over the frames. */
    controlsBarColor?: string;
    /** Foreground of the controls bar: play/pause icon, played track, thumb and time text. */
    controlsColor?: string;
    /** Idle (not yet played) part of the seek track. */
    controlsTrackColor?: string;
    onError?: (error: Error) => void;
    onTimeUpdate?: (currentTime: number, duration: number) => void;
    /** Fires when the user toggles playback through the controls bar. */
    onPausedChange?: (paused: boolean) => void;
    /** Fires when the user seeks through the controls bar (press or drag on the track). */
    onSeek?: (currentTime: number) => void;
}
export declare const Video: import("../shared").MarkedComponent<VideoProps>;
/**
 * Scene-private draw prop injected by `syncVideos`: the node's dedicated element, so each
 * `<Video>` paints (and is controlled) independently of other same-src nodes. Absent when
 * `drawVideo` runs outside the engine, which then falls back to the shared src pool.
 */
export interface VideoDrawProps extends VideoProps {
    _videoElement?: HTMLVideoElement;
    _videoFrame?: HTMLCanvasElement;
    _videoControlsVisible?: boolean;
    /** Pending seek ratio while the user drags the track: the bar previews this position and
     *  the element is only seeked once, on pointer release. Written by the engine's seek
     *  gesture handlers; absent outside a gesture. */
    _videoScrubRatio?: number;
}
/**
 * Applies the declarative playback control (`muted`/`loop`/`currentTime`/`paused`/`autoplay`)
 * to the pooled element. Runs in the engine's per-frame advance pass — never in the draw path —
 * so painting (including image export through `renderTo`) cannot mutate playback state.
 */
export declare function applyVideoControl(video: HTMLVideoElement, props: VideoProps, beforeSeek?: () => void): void;
export declare function drawVideo(context: CanvasRenderingContext2D, props: VideoDrawProps): void;
