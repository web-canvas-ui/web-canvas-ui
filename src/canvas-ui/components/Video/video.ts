import type { CanvasVideoState, TransformProps } from '../../types';
import { createComponent } from '../shared';
import { acquireCanvasVideoElement, peekCanvasVideo } from '../../video-assets';
import {
    canvasFont,
    roundRectPath,
    drawFitMedia,
    measureTextWidth,
    number,
    string,
    themeColor,
    type MediaObjectFit,
} from '../draw-utils';
import { formatVideoTime, videoControlsLayout, VIDEO_CONTROLS_FONT } from './logic';

export interface VideoProps extends TransformProps {
    src: string;
    width?: number;
    height?: number;
    objectFit?: MediaObjectFit;
    /** Start playback as soon as the frame draws; browsers still require `muted` for autoplay. */
    autoplay?: boolean;
    loop?: boolean;
    /** Mutes the video. Default: true; native fullscreen controls can change it. */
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

export const Video = createComponent<VideoProps>('video');

/**
 * Scene-private draw prop injected by `syncVideos`: the node's dedicated element, so each
 * `<Video>` paints (and is controlled) independently of other same-src nodes. Absent when
 * `drawVideo` runs outside the engine, which then falls back to the shared src pool.
 */
export interface VideoDrawProps extends VideoProps {
    _videoElement?: CanvasVideoState;
    _videoFrame?: CanvasImageSource;
    _videoControlsVisible?: boolean;
    _videoLoadError?: boolean;
    /** Pending seek ratio while the user drags the track: the bar previews this position and
     *  the element is only seeked once, on pointer release. Written by the engine's seek
     *  gesture handlers; absent outside a gesture. */
    _videoScrubRatio?: number;
}

/**
 * Applies the declarative playback control (`loop`/`currentTime`/`paused`/`autoplay`)
 * to the pooled element. Runs in the engine's per-frame advance pass — never in the draw path —
 * so painting (including image export through `renderTo`) cannot mutate playback state.
 */
export function applyVideoControl(
    video: CanvasVideoState,
    props: VideoProps,
    beforeSeek?: () => void,
): void {
    if (typeof props.loop === 'boolean') video.loop = props.loop;
    if (typeof props.currentTime === 'number' && Number.isFinite(props.currentTime)) {
        // Only seek on an actual change, otherwise the per-frame seek would fight playback.
        const target = Math.max(0, props.currentTime);
        if (Math.abs(video.currentTime - target) > 1e-4) {
            beforeSeek?.();
            video.currentTime = target;
        }
    }
    if (props.paused === false || (props.autoplay && props.paused !== true)) {
        // `play()` rejects under autoplay policies or before user gesture; a rejection just
        // means the video stays paused and its first frame still paints on the next pass.
        // An element that is already playing is left alone instead of being resumed every frame.
        if (video.paused) void video.play().catch(() => undefined);
    } else if (props.paused === true && !video.paused) {
        video.pause();
    }
}

// The engine's single rAF loop drives rendering; `advanceVideos` applies playback control from
// the cached node list and keeps the scene dirty while any video is playing, so this draw is
// pure painting: it paints this node's element's current frame at 0,0 (the renderer already
// applied x/y/rotation/scale for the node).
export function drawVideo(context: CanvasRenderingContext2D, props: VideoDrawProps): void {
    const src = props.src;
    if (typeof src !== 'string' || !src) return;
    if (props._videoLoadError) {
        const width = number(props.width, props._videoElement?.videoWidth || 300);
        const height = number(props.height, props._videoElement?.videoHeight || 150);
        if (width <= 0 || height <= 0) return;
        context.save();
        context.fillStyle = '#f5f5f5';
        context.fillRect(0, 0, width, height);
        context.fillStyle = '#666';
        context.font = canvasFont(14);
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText('Video failed to load', width / 2, height / 2, Math.max(0, width - 16));
        context.restore();
        return;
    }
    const video = props._videoElement ?? peekCanvasVideo(src) ?? acquireCanvasVideoElement(src);
    const width = number(props.width, video.videoWidth);
    const height = number(props.height, video.videoHeight);
    // `videoWidth` is 0 until metadata arrives; painting then would throw IndexSizeError. The
    // save/restore pair only wraps the media paint so an unready video with no controls leaves
    // the context untouched.
    const workerProxy = 'workerProxy' in video && video.workerProxy === true;
    const pictureInPicture = 'pictureInPicture' in video && video.pictureInPicture === true;
    const useVideoElement =
        !pictureInPicture &&
        !workerProxy &&
        video.readyState >= 2 &&
        !video.seeking &&
        video.videoWidth > 0;
    const source: CanvasImageSource | undefined = useVideoElement
        ? (video as unknown as CanvasImageSource)
        : props._videoFrame;
    if (source) {
        const sourceWidth = useVideoElement ? video.videoWidth : mediaDimension(source, 'width');
        const sourceHeight = useVideoElement ? video.videoHeight : mediaDimension(source, 'height');
        context.save();
        drawFitMedia(
            context,
            source,
            sourceWidth,
            sourceHeight,
            width,
            height,
            props.objectFit ?? 'contain',
        );
        context.restore();
    }
    // The controls bar paints even before metadata arrives, so the video never sits dead on
    // screen: a paused clip shows its toggle and an empty track from the very first frame.
    if (
        props.controls === true &&
        !pictureInPicture &&
        (props.controlsOnHover !== true || props._videoControlsVisible === true)
    ) {
        drawVideoControls(context, props, video, width, height);
    }
}

const VIDEO_CONTROLS_BAR = 'rgba(0, 0, 0, 0.55)';
const VIDEO_CONTROLS_FOREGROUND = '#fff';
const VIDEO_CONTROLS_TRACK = 'rgba(255, 255, 255, 0.35)';

function drawVideoControls(
    context: CanvasRenderingContext2D,
    props: VideoDrawProps,
    video: CanvasVideoState,
    width: number,
    height: number,
): void {
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    // While a seek gesture is pending, the bar previews the pending position: the element
    // is only seeked on release, so its `currentTime` still holds the pre-seek position
    // during the drag.
    const currentTime =
        typeof props._videoScrubRatio === 'number'
            ? duration * Math.min(1, Math.max(0, props._videoScrubRatio))
            : duration > 0
              ? Math.min(Math.max(0, video.currentTime), duration)
              : 0;
    const timeText = `${formatVideoTime(currentTime)} / ${formatVideoTime(duration)}`;
    const textWidth = measureTextWidth(timeText, VIDEO_CONTROLS_FONT);
    const layout = videoControlsLayout(width, height, textWidth);
    if (width <= 0 || height <= 0 || layout.bar.height <= 0) return;
    const foreground = string(
        props.controlsColor,
        themeColor(context, '--canvas-ui-video-controls-color', VIDEO_CONTROLS_FOREGROUND),
    );
    const centerY = layout.track.y + layout.track.height / 2;
    context.fillStyle = string(
        props.controlsBarColor,
        themeColor(context, '--canvas-ui-video-controls-bar', VIDEO_CONTROLS_BAR),
    );
    context.fillRect(0, layout.bar.y, width, layout.bar.height);
    drawVideoPlayIcon(
        context,
        foreground,
        layout.play.x + layout.play.width / 2,
        centerY,
        video.paused || video.ended,
    );
    if (layout.fullscreen.width > 0) {
        drawVideoFullscreenIcon(
            context,
            foreground,
            layout.fullscreen.x + layout.fullscreen.width / 2,
            centerY,
        );
    }

    if (layout.track.width <= 0) return;
    context.fillStyle = string(
        props.controlsTrackColor,
        themeColor(context, '--canvas-ui-video-controls-track', VIDEO_CONTROLS_TRACK),
    );
    context.beginPath();
    roundRectPath(
        context,
        layout.track.x,
        layout.track.y,
        layout.track.width,
        layout.track.height,
        2,
    );
    context.fill();
    const ratio = duration > 0 ? currentTime / duration : 0;
    if (ratio > 0) {
        context.fillStyle = foreground;
        context.beginPath();
        roundRectPath(
            context,
            layout.track.x,
            layout.track.y,
            layout.track.width * ratio,
            layout.track.height,
            2,
        );
        context.fill();
    }
    context.beginPath();
    context.arc(layout.track.x + layout.track.width * ratio, centerY, 4, 0, Math.PI * 2);
    context.fillStyle = foreground;
    context.fill();
    context.font = VIDEO_CONTROLS_FONT;
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    context.fillText(timeText, width - 36 - textWidth, centerY);
}

function mediaDimension(source: CanvasImageSource, key: 'width' | 'height'): number {
    return Number(Reflect.get(source, key) ?? 0);
}

function drawVideoFullscreenIcon(
    context: CanvasRenderingContext2D,
    color: string,
    centerX: number,
    centerY: number,
): void {
    context.strokeStyle = color;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(centerX - 6, centerY - 2);
    context.lineTo(centerX - 6, centerY - 6);
    context.lineTo(centerX - 2, centerY - 6);
    context.moveTo(centerX + 2, centerY - 6);
    context.lineTo(centerX + 6, centerY - 6);
    context.lineTo(centerX + 6, centerY - 2);
    context.moveTo(centerX + 6, centerY + 2);
    context.lineTo(centerX + 6, centerY + 6);
    context.lineTo(centerX + 2, centerY + 6);
    context.moveTo(centerX - 2, centerY + 6);
    context.lineTo(centerX - 6, centerY + 6);
    context.lineTo(centerX - 6, centerY + 2);
    context.stroke();
}

function drawVideoPlayIcon(
    context: CanvasRenderingContext2D,
    color: string,
    centerX: number,
    centerY: number,
    paused: boolean,
): void {
    context.fillStyle = color;
    context.beginPath();
    if (paused) {
        context.moveTo(centerX - 4, centerY - 6);
        context.lineTo(centerX - 4, centerY + 6);
        context.lineTo(centerX + 6, centerY);
    } else {
        context.moveTo(centerX - 5, centerY - 6);
        context.lineTo(centerX - 5, centerY + 6);
        context.lineTo(centerX - 1, centerY + 6);
        context.lineTo(centerX - 1, centerY - 6);
        context.moveTo(centerX + 1, centerY - 6);
        context.lineTo(centerX + 1, centerY + 6);
        context.lineTo(centerX + 5, centerY + 6);
        context.lineTo(centerX + 5, centerY - 6);
    }
    context.closePath();
    context.fill();
}
